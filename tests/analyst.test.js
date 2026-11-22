import test from "node:test";
import assert from "node:assert/strict";
import {
  applyLiveConsensus,
  isStale,
  parseAnalystSummary,
} from "../src/analyst.js";
import peerSeed from "../src/peers.json" with { type: "json" };

const r = (raw) => ({ raw, fmt: String(raw) });
const day = (iso) => Date.parse(`${iso}T15:00:00Z`) / 1000;
const summary = {
  quoteSummary: {
    result: [
      {
        financialData: {
          currentPrice: r(1.25),
          targetMeanPrice: r(6),
          targetMedianPrice: r(6),
          targetLowPrice: r(5),
          targetHighPrice: r(7),
          numberOfAnalystOpinions: r(4),
        },
        earningsTrend: {
          trend: [
            { period: "0q", endDate: "2026-12-31" },
            {
              period: "0y",
              endDate: "2026-12-31",
              revenueEstimate: {
                avg: r(162240000),
                low: r(162000000),
                high: r(162500000),
                numberOfAnalysts: r(5),
              },
              earningsEstimate: {
                avg: r(-0.29),
                low: r(-0.29),
                high: r(-0.29),
                numberOfAnalysts: r(1),
              },
            },
            {
              period: "+1y",
              endDate: "2027-12-31",
              revenueEstimate: {
                avg: r(177000000),
                low: r(175700000),
                high: r(178600000),
                numberOfAnalysts: r(5),
              },
              earningsEstimate: {
                avg: {},
                low: {},
                high: {},
                numberOfAnalysts: r(0),
              },
            },
          ],
        },
        upgradeDowngradeHistory: {
          history: [
            {
              epochGradeDate: day("2026-09-10"),
              firm: "BTIG",
              toGrade: "Buy",
              priceTargetAction: "Maintains",
              currentPriceTarget: 6,
              priorPriceTarget: 6,
            },
            {
              epochGradeDate: day("2026-11-05"),
              firm: "B. Riley Securities",
              toGrade: "Buy",
              priceTargetAction: "Raises",
              currentPriceTarget: 6,
              priorPriceTarget: 5,
            },
            {
              epochGradeDate: day("2026-09-04"),
              firm: "B. Riley Securities",
              toGrade: "Buy",
              priceTargetAction: "Announces",
              currentPriceTarget: 5,
              priorPriceTarget: 0,
            },
            {
              epochGradeDate: day("2025-03-05"),
              firm: "Citizens Capital Markets",
              toGrade: "Market Outperform",
              priceTargetAction: "Raises",
              currentPriceTarget: 7,
              priorPriceTarget: 3,
            },
          ],
        },
      },
    ],
  },
};

test("Yahoo's summary becomes ranges in $m, a target and one row per firm", () => {
  const a = parseAnalystSummary(summary);
  assert.equal(a.price, 1.25);
  assert.deepEqual(a.target, { mean: 6, median: 6, low: 5, high: 7, n: 4 });
  assert.deepEqual(a.years[2026].revenue, {
    avg: 162.24,
    low: 162,
    high: 162.5,
    n: 5,
  });
  assert.deepEqual(a.years[2026].eps, {
    avg: -0.29,
    low: -0.29,
    high: -0.29,
    n: 1,
  });
  assert.equal(a.years[2027].eps, null, "no EPS estimate means none, not zero");
  assert.deepEqual(
    a.firms.map((f) => [f.firm, f.target, f.prior, f.date]),
    [
      ["B. Riley Securities", 6, 5, "2026-11-05"],
      ["BTIG", 6, 6, "2026-09-10"],
      ["Citizens Capital Markets", 7, 3, "2025-03-05"],
    ],
  );
  assert.equal(parseAnalystSummary({}), null);
});

test("targets older than a year are stale", () => {
  const now = Date.parse("2026-11-22T12:00:00Z");
  assert.equal(isStale("2025-03-05", now), true);
  assert.equal(isStale("2026-11-05", now), false);
});

test("live consensus replaces seeded averages and prices, nothing else", () => {
  const live = {
    fetchedAt: "2026-11-22T10:00:00Z",
    companies: {
      bway: {
        price: 9.5,
        years: { 2027: { revenue: { avg: 90 }, eps: { avg: 0.55 } } },
      },
      stim: parseAnalystSummary(summary),
    },
  };
  const out = applyLiveConsensus(peerSeed, live);
  const bway = out.companies.find((c) => c.id === "bway");
  const seedBway = peerSeed.companies.find((c) => c.id === "bway");
  assert.equal(bway.years[2027].revenue, 90);
  assert.equal(bway.years[2027].eps, 0.55);
  assert.equal(bway.years[2027].opIncome, seedBway.years[2027].opIncome);
  assert.equal(bway.price, 9.5);
  assert.equal(bway.priceDate, "2026-11-22");
  assert.equal(bway.shares, seedBway.shares);
  assert.deepEqual(bway.years[2025], seedBway.years[2025], "actuals untouched");
  assert.equal(out.neuronetics.years[2027].revenue, 177);
  assert.equal(
    out.neuronetics.years[2027].eps,
    peerSeed.neuronetics.years[2027].eps,
  );
  assert.equal(out.live, "2026-11-22");
  assert.equal(applyLiveConsensus(peerSeed, null), peerSeed);
});
