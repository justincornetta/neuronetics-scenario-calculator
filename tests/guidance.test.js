import test from "node:test";
import assert from "node:assert/strict";
import { calculate, format, newCase } from "../src/model.js";
import { seedNotes } from "../src/seedNotes.js";
import {
  FY2026_GUIDANCE,
  guidanceHelp,
  guidanceRead,
} from "../src/guidance.js";

const guide = (id) => FY2026_GUIDANCE.find((g) => g.id === id);

test("FY2026 guidance is the three Nov 4 2026 ranges, and the notes still say so", () => {
  assert.deepEqual(
    FY2026_GUIDANCE.map((g) => [g.id, g.low, g.high, g.unit]),
    [
      ["revenue", 160, 164, "money"],
      ["margin", 49, 50, "pct"],
      ["opex", 92.5, 95.5, "money"],
    ],
  );
  assert.match(seedNotes["baseline-combined-revenue"], /\$160–164M/);
  assert.match(seedNotes["baseline-combined-margin"], /49–50%/);
  assert.match(seedNotes["baseline-combined-opex"], /\$92\.5–95\.5M/);
  for (const g of FY2026_GUIDANCE) assert.ok(g.points.length <= 3);
});

test("rounded table figures decide below, within and above", () => {
  const revenue = guide("revenue");
  assert.equal(guidanceRead(159.994, revenue).status, "below");
  assert.equal(guidanceRead(159.995, revenue).status, "within");
  assert.equal(guidanceRead(160, revenue).status, "within");
  assert.equal(guidanceRead(164, revenue).status, "within");
  assert.equal(guidanceRead(164.004, revenue).status, "within");
  assert.equal(guidanceRead(164.005, revenue).status, "above");
  const margin = guide("margin");
  assert.equal(guidanceRead(48.94, margin).status, "below");
  assert.equal(guidanceRead(48.95, margin).status, "within");
  assert.equal(guidanceRead(50.04, margin).status, "within");
  assert.equal(guidanceRead(50.05, margin).status, "above");
  assert.equal(guidanceRead(null, margin).status, "nm");
});

test("the mark sits left of the range, inside it, or right of it", () => {
  const revenue = guide("revenue");
  assert.equal(guidanceRead(150, revenue).mark, 0);
  assert.equal(guidanceRead(160, revenue).mark, 12);
  assert.equal(guidanceRead(162, revenue).mark, 50);
  assert.equal(guidanceRead(164, revenue).mark, 88);
  assert.equal(guidanceRead(170, revenue).mark, 100);
  assert.equal(guidanceRead(null, guide("margin")).mark, null);
});

test("the explanation uses the case figure at table rounding", () => {
  const opex = guide("opex");
  const read = guidanceRead(90, opex);
  const help = guidanceHelp(read, opex);
  assert.equal(read.caseText, "$90.00m");
  assert.match(help.what, /\$90\.00m/);
  assert.match(help.what, /below/);
  assert.match(help.what, /\$92\.50m–\$95\.50m/);
  assert.match(help.points.join(" "), /\$89–92m/);
  assert.match(help.points.join(" "), /not compared/);
  assert.match(help.source, /November 4, 2026/);
  const margin = guidanceHelp(
    guidanceRead(51.325, guide("margin")),
    guide("margin"),
  );
  assert.match(margin.what, /51\.3%/);
  assert.match(margin.what, /above/);
});

test("the seeded case is scored from its own FY2026 results", () => {
  const year = calculate(newCase())[2026];
  const reads = Object.fromEntries(
    FY2026_GUIDANCE.map((g) => [g.id, guidanceRead(g.get(year), g)]),
  );
  assert.equal(reads.revenue.caseText, format(year.revenue, "money"));
  assert.equal(reads.margin.caseText, format(year.margin, "pct"));
  assert.equal(reads.opex.caseText, format(year.opex, "money"));
  assert.equal(reads.revenue.status, "within");
  assert.equal(reads.margin.status, "above");
  assert.equal(reads.opex.status, "within");
  assert.equal(reads.revenue.caseText, "$163.89m");
  assert.equal(reads.margin.caseText, "51.3%");
});
