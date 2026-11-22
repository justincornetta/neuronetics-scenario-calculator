// Analyst consensus from Yahoo Finance's free quote summary: revenue and EPS
// estimates (average, low, high, number of analysts), the consensus price
// target, and each firm's latest rating and target. scenario-api fetches it
// once a day; the Peers section shows it.
export const ANALYST_TICKERS = { bway: "BWAY", lfst: "LFST", stim: "STIM" };
export const ANALYST_MODULES =
  "earningsTrend,financialData,upgradeDowngradeHistory";
export const STALE_DAYS = 365;

const raw = (v) => {
  const n = v && typeof v === "object" ? v.raw : v;
  return Number.isFinite(n) ? n : null;
};
const estimate = (e, scale = 1) => {
  const avg = raw(e?.avg);
  if (avg === null) return null;
  const s = (n) => (n === null ? null : n / scale);
  return {
    avg: s(avg),
    low: s(raw(e.low)),
    high: s(raw(e.high)),
    n: raw(e.numberOfAnalysts),
  };
};
const isoDay = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 10);

// One company's quote summary → the figures the Peers section uses.
// Revenue is in $m; EPS and prices in $.
export function parseAnalystSummary(json) {
  const result = json?.quoteSummary?.result?.[0];
  if (!result) return null;
  const fin = result.financialData || {};
  const years = {};
  for (const t of result.earningsTrend?.trend || []) {
    if (t.period !== "0y" && t.period !== "+1y") continue;
    const year = Number(String(t.endDate || "").slice(0, 4));
    if (!year) continue;
    const revenue = estimate(t.revenueEstimate, 1e6),
      eps = estimate(t.earningsEstimate);
    if (revenue || eps) years[year] = { revenue, eps };
  }
  const mean = raw(fin.targetMeanPrice);
  const target =
    mean === null
      ? null
      : {
          mean,
          median: raw(fin.targetMedianPrice),
          low: raw(fin.targetLowPrice),
          high: raw(fin.targetHighPrice),
          n: raw(fin.numberOfAnalystOpinions),
        };
  // Latest action per firm, newest first.
  const seen = new Set(),
    firms = [];
  const history = [...(result.upgradeDowngradeHistory?.history || [])].sort(
    (a, b) => (b.epochGradeDate || 0) - (a.epochGradeDate || 0),
  );
  for (const h of history) {
    const firm = String(h.firm || "").trim();
    if (!firm || seen.has(firm) || !h.epochGradeDate) continue;
    seen.add(firm);
    firms.push({
      firm,
      rating: String(h.toGrade || "").trim(),
      target:
        Number(h.currentPriceTarget) > 0 ? Number(h.currentPriceTarget) : null,
      prior: Number(h.priorPriceTarget) > 0 ? Number(h.priorPriceTarget) : null,
      action: String(h.priceTargetAction || "").trim(),
      date: isoDay(h.epochGradeDate),
    });
  }
  return {
    price: raw(fin.currentPrice),
    target,
    years,
    firms,
  };
}

export const isStale = (date, now = Date.now()) =>
  now - Date.parse(`${date}T12:00:00Z`) > STALE_DAYS * 864e5;

// Lay live consensus over the seeded peer figures: revenue and EPS averages
// for the years Yahoo covers, and peers' latest prices. Everything else
// (cash, debt, shares, estimated operating income and EBITDA) stays seeded.
export function applyLiveConsensus(seed, live) {
  if (!live?.companies) return seed;
  const next = JSON.parse(JSON.stringify(seed));
  const day = live.fetchedAt ? live.fetchedAt.slice(0, 10) : null;
  const fill = (years, data) => {
    for (const [y, est] of Object.entries(data?.years || {})) {
      if (!years[y] || years[y].actual) continue;
      if (est.revenue?.avg != null) years[y].revenue = est.revenue.avg;
      if (est.eps?.avg != null) years[y].eps = est.eps.avg;
    }
  };
  for (const co of next.companies) {
    const data = live.companies[co.id];
    if (!data) continue;
    fill(co.years, data);
    if (data.price > 0) {
      co.price = data.price;
      if (day) co.priceDate = day;
    }
  }
  fill(next.neuronetics.years, live.companies.stim);
  next.live = day;
  return next;
}
