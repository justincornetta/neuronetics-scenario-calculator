import test from "node:test";
import assert from "node:assert/strict";
import {
  newCase,
  POST_OFFERING,
  calculate,
  seed,
  valueCase,
  marketToday,
  impliedMultiple,
  clone,
  contributions,
  parseBackup,
  validateCase,
  formula,
  consolidatedRows,
  shareRows,
  differences,
  getAt,
  costMethod,
  baselineQuarter,
  updateCostInput,
  linkShares,
} from "../src/model.js";
import quarterly from "../src/quarterly.json" with { type: "json" };
const near = (a, b, e = 1e-7) =>
  assert.ok(Math.abs(a - b) < e, `${a} differs from ${b}`);
test("legacy saved cases acquire cost methods without changing financial results", () => {
  const old = newCase();
  delete old.costMethods;
  for (const y of [2027, 2028]) {
    delete old.forecast[y].ns.cogs;
    delete old.forecast[y].ns.costGrowth;
    delete old.forecast[y].gb.cogs;
    delete old.forecast[y].gb.margin;
  }
  old.base.ns.revenue = 60;
  old.forecast[2027].gb.costGrowth = 12;
  const before = calculate(old);
  const migrated = parseBackup(JSON.stringify({ version: 1, cases: [old] }))[0];
  for (const y of [2026, 2027, 2028]) {
    near(calculate(migrated)[y].op, before[y].op);
    near(calculate(migrated)[y].eps, before[y].eps);
    assert.equal(costMethod(migrated, y, "ns").mode, "margin");
    assert.equal(costMethod(migrated, y, "gb").mode, "costs");
  }
  assert.deepEqual(migrated.base, old.base);
  assert.equal(migrated.id, old.id);
});
test("switching either segment and year preserves all rolled-up results", () => {
  let c = newCase();
  const before = calculate(c);
  for (const y of [2026, 2027, 2028])
    for (const s of ["ns", "gb"]) {
      const original = costMethod(c, y, s).mode;
      c = updateCostInput(
        c,
        `costMethods.${y}.${s}.mode`,
        original === "margin" ? "costs" : "margin",
      );
      c = updateCostInput(c, `costMethods.${y}.${s}.mode`, original);
      for (const year of [2026, 2027, 2028])
        for (const key of ["op", "net", "eps"])
          near(calculate(c)[year][key], before[year][key]);
    }
  validateCase(c);
});
test("Q4 margin holds as revenue changes; dollar costs hold in cost mode", () => {
  let c = newCase();
  c = updateCostInput(c, "base.ns.margin", 70);
  c = updateCostInput(c, "base.ns.revenue", seed.nineMonths.ns.revenue + 20);
  near(baselineQuarter(c, "ns").cogs, 6);
  near(baselineQuarter(c, "ns").gp, 14);
  c = updateCostInput(c, "base.ns.revenue", seed.nineMonths.ns.revenue);
  assert.equal(baselineQuarter(c, "ns").margin, null);
  c = updateCostInput(c, "base.ns.revenue", seed.nineMonths.ns.revenue + 20);
  near(baselineQuarter(c, "ns").cogs, 6);
  near(
    calculate(c)[2026].ns.margin,
    ((c.base.ns.revenue - c.base.ns.cogs) / c.base.ns.revenue) * 100,
  );
  c = updateCostInput(c, "costMethods.2026.ns.mode", "costs");
  c = updateCostInput(c, "base.ns.revenue", seed.nineMonths.ns.revenue + 30);
  near(baselineQuarter(c, "ns").cogs, 6);
  near(baselineQuarter(c, "ns").margin, 80);
});
test("direct dollar forecasts and margin forecasts flow into earnings and valuation", () => {
  let c = newCase();
  c = updateCostInput(c, "costMethods.2028.ns.mode", "costs");
  c = updateCostInput(c, "costMethods.2028.ns.basis", "dollars");
  c = updateCostInput(c, "forecast.2028.ns.cogs", 10);
  c = updateCostInput(c, "costMethods.2028.gb.mode", "margin");
  c = updateCostInput(c, "forecast.2028.gb.margin", 50);
  const before = calculate(c)[2028],
    price = valueCase(c).present;
  c = updateCostInput(c, "forecast.2028.ns.cogs", 11);
  const after = calculate(c)[2028];
  near(after.op, before.op - 1);
  near(after.common, before.common - 1);
  near(
    valueCase(c).present,
    price - c.valuation.multiple / after.effectiveDiluted,
  );
  near(after.gb.cogs, after.gb.revenue * 0.5);
  assert.match(formula(c, calculate(c), "ns", "cogs", 2028), /input/);
  assert.match(formula(c, calculate(c), "gb", "cogs", 2028), /gross margin/);
});
test("negative margin and zero-revenue costs are preserved without invalid conversions", () => {
  let c = newCase();
  c = updateCostInput(c, "costMethods.2027.gb.basis", "dollars");
  c = updateCostInput(c, "forecast.2027.gb.cogs", 200);
  const before = calculate(c)[2027].gb;
  c = updateCostInput(c, "costMethods.2027.gb.mode", "margin");
  assert.ok(c.forecast[2027].gb.margin < 0);
  near(calculate(c)[2027].gb.cogs, before.cogs);
  validateCase(c);
  c = updateCostInput(c, "costMethods.2027.gb.mode", "costs");
  c = updateCostInput(c, "forecast.2027.gb.revenueGrowth", -100);
  assert.throws(
    () => updateCostInput(c, "costMethods.2027.gb.mode", "margin"),
    /positive revenue/,
  );
  c = updateCostInput(c, "forecast.2027.gb.cogs", 0);
  c = updateCostInput(c, "costMethods.2028.gb.basis", "dollars");
  assert.throws(
    () => updateCostInput(c, "costMethods.2028.gb.basis", "growth"),
    /prior-year/,
  );
});
test("cost method and amounts round-trip in backups and reject invalid values", () => {
  let c = updateCostInput(newCase(), "costMethods.2027.ns.mode", "costs");
  c = updateCostInput(c, "forecast.2027.ns.cogs", 15);
  assert.deepEqual(
    parseBackup(JSON.stringify({ version: 1, cases: [c] }))[0],
    c,
  );
  const bad = clone(c);
  bad.costMethods[2026].ns.mode = "guess";
  assert.throws(() => validateCase(bad), /cost method/);
  bad.costMethods[2026].ns.mode = "margin";
  bad.forecast[2027].ns.cogs = -1;
  assert.throws(() => validateCase(bad), /segment assumption/);
});
test("2025 reconciles to audited annual segment and consolidated figures", () => {
  const r = calculate(newCase())[2025];
  near(r.revenue, 149.157);
  near(r.ns.profit, 3.243);
  near(r.gb.profit, -3.167);
  near(r.opex, 103.744);
  near(r.op, -31.436);
  near(r.pretax, -39.135);
  near(r.common, -38.998);
  near(r.eps, -38.998 / 65.951);
  near(seed.capital2025.cash, 28.134);
});
test("annual forecast reproduces workbook totals without a hidden adjustment", () => {
  const r = calculate(newCase());
  near(r[2026].op, -8.9646447);
  near(r[2027].op, 0.511);
  near(r[2028].op, 14.18070879);
  near(r[2028].common, 4.407595662);
  near(r[2028].eps, 0.04305999608);
});
test("2028 compounds from changed 2027 and independent 2028 assumptions", () => {
  const c = newCase();
  c.forecast[2027].ns.revenueGrowth = 10;
  c.forecast[2028].ns.revenueGrowth = 20;
  const r = calculate(c);
  near(r[2028].ns.revenue, c.base.ns.revenue * 1.1 * 1.2);
});
test("NeuroStar margin and Greenbrook cost growth use different bases", () => {
  const c = newCase();
  c.forecast[2027].ns.margin = 80;
  c.forecast[2027].gb.revenueGrowth = 50;
  c.forecast[2027].gb.costGrowth = 5;
  const r = calculate(c)[2027];
  near(r.ns.cogs, r.ns.revenue * 0.2);
  near(r.gb.cogs, c.base.gb.cogs * 1.05);
});
test("corporate costs included once and negative NCI increases common earnings", () => {
  const c = newCase();
  c.base.nci = -2;
  const r = calculate(c)[2026];
  near(r.op, r.ns.profit + r.gb.profit - r.corporate - r.adjustment);
  near(r.common, r.net + 2);
});
test("rate tax has no loss benefit; direct tax preserves explicit annual benefit", () => {
  const c = newCase();
  c.base.taxMode = "rate";
  c.base.taxRate = 25;
  near(calculate(c)[2026].tax, 0);
  c.base.taxMode = "dollars";
  c.base.tax = -1;
  near(calculate(c)[2026].net, calculate(c)[2026].pretax + 1);
  c.forecast[2028].taxMode = "rate";
  c.forecast[2028].taxRate = 25;
  const r = calculate(c)[2028];
  near(r.tax, Math.max(r.pretax, 0) * 0.25);
});
test("loss-year antidilution and positive-year total share denominator", () => {
  const c = newCase();
  c.base.diluted = 200;
  const r = calculate(c);
  near(r[2026].effectiveDiluted, c.base.basic);
  near(r[2028].effectiveDiluted, c.forecast[2028].diluted);
});
test("zero revenue yields no margin, not zero or Infinity", () => {
  const c = newCase();
  c.base.ns.revenue = 0;
  c.base.gb.revenue = 0;
  const r = calculate(c);
  assert.equal(r[2026].ns.margin, null);
  assert.equal(r[2028].margin, null);
});
test("P/E does not apply cash bridge or divide shares twice", () => {
  const c = newCase(),
    r = calculate(c)[2028],
    v = valueCase(c);
  near(v.price, r.eps * 20);
  c.valuation.current.debt = 999;
  c.valuation.current.fullyDiluted = 999;
  near(valueCase(c).price, v.price);
});
test("EV uses cash, principal debt, NCI and preferred bridge then valuation shares", () => {
  const c = newCase();
  c.valuation.metric = "ev";
  c.valuation.base = "ev";
  c.valuation.multiple = 20;
  c.valuation.current = {
    ...c.valuation.current,
    cash: 10,
    debt: 50,
    nci: 2,
    preferred: 1,
    basic: 100,
    fullyDiluted: 110,
  };
  const v = valueCase(c),
    op = calculate(c)[2028].op;
  near(v.ev, op * 20);
  near(v.equity, op * 20 + 10 - 50 - 2 - 1);
  near(v.price, v.equity / 110);
});
test("market/common earnings and equivalent P/E coincide at same denominator", () => {
  const c = newCase();
  c.valuation.metric = "market";
  c.valuation.current.fullyDiluted = calculate(c)[2028].effectiveDiluted;
  near(valueCase(c).price, calculate(c)[2028].eps * 20);
});
test("negative earnings and negative implied common equity are not meaningful", () => {
  const c = newCase();
  c.valuation.year = 2027;
  assert.equal(valueCase(c).price, null);
  c.valuation.year = 2028;
  c.valuation.metric = "ev";
  c.valuation.base = "ev";
  c.valuation.current.debt = 1e4;
  assert.equal(valueCase(c).price, null);
});
test("discounting uses dated elapsed years, and future capital inputs", () => {
  const c = newCase();
  c.valuation.mode = "future";
  c.valuation.future = {
    year: 2028,
    metric: "market",
    base: "market",
    multiple: 20,
  };
  c.valuation.discount = 12;
  c.valuation.asOf = "2026-12-31";
  c.valuation.target.fullyDiluted = 120;
  const v = valueCase(c);
  near(v.years, 2, 1e-2);
  near(v.price, (calculate(c)[2028].common * 20) / 120);
  near(v.present, v.price / 1.12 ** v.years);
  c.valuation.asOf = "2029-01-31";
  assert.equal(valueCase(c).present, null);
});
test("comparison profit bridge reconciles exactly after multiple coupled changes", () => {
  const a = newCase(),
    b = clone(a);
  b.forecast[2027].ns.revenueGrowth = 30;
  b.forecast[2028].gb.costGrowth = 20;
  b.forecast[2028].taxMode = "rate";
  b.forecast[2028].taxRate = 25;
  b.base.corporate += 2;
  b.forecast[2028].nci = -1;
  for (const y of [2027, 2028])
    near(
      contributions(a, b, y).reduce((t, x) => t + x.delta, 0),
      calculate(b)[y].common - calculate(a)[y].common,
    );
});
test("a clone is independent; source history never mutates", () => {
  const a = newCase(),
    b = clone(a),
    history = clone(seed.history);
  b.base.ns.revenue += 10;
  assert.notEqual(a.base.ns.revenue, b.base.ns.revenue);
  calculate(b);
  assert.deepEqual(seed.history, history);
});
test("backup validates before import, rejecting missing fields, unsafe values and duplicates", () => {
  const c = newCase();
  assert.equal(
    parseBackup(JSON.stringify({ version: 1, cases: [c] })).length,
    1,
  );
  for (const mutate of [
    (x) => delete x.base.ns,
    (x) => (x.base.basic = 0),
    (x) => (x.forecast[2028].ns.margin = 101),
    (x) => (x.valuation.metric = "unknown"),
    (x) => (x.valuation.current.basic = 0),
    (x) => (x.base.diluted = 1),
  ]) {
    const bad = clone(c);
    mutate(bad);
    assert.throws(() => validateCase(bad));
  }
  assert.throws(() =>
    parseBackup(JSON.stringify({ version: 1, cases: [c, c] })),
  );
  assert.throws(() => parseBackup("{bad"));
});
test("every displayed result has a formula for every year", () => {
  const c = newCase(),
    r = calculate(c);
  for (const y of [2025, 2026, 2027, 2028])
    for (const scope of ["ns", "gb"])
      for (const k of [
        "revenue",
        "cogs",
        "gp",
        "margin",
        "sga",
        "rd",
        "opex",
        "profit",
      ]) {
        const f = formula(c, r, scope, k, y);
        assert.ok(f.length > 20);
        assert.ok(!/undefined|NaN/.test(f));
      }
});

test("consolidated and share explanations cover each displayed year", () => {
  const c = newCase(),
    r = calculate(c);
  for (const y of [2025, 2026, 2027, 2028])
    for (const [key] of [...consolidatedRows, ...shareRows]) {
      const f = formula(c, r, "", key, y);
      assert.ok(f.length > 20);
      assert.ok(!/undefined|NaN/.test(f), key + " " + y);
    }
});

test("quarterly actuals reconcile to 2025 full year and reported 2026 nine months", () => {
  const paths = ["ns", "gb"]
    .flatMap((s) => ["revenue", "cogs", "sga", "rd"].map((k) => `${s}.${k}`))
    .concat([
      "corporate",
      "adjustment",
      "interest",
      "debtLoss",
      "other",
      "tax",
      "nci",
    ]);
  for (const [year, expected, count] of [
    [2025, seed.history, 4],
    [2026, seed.nineMonths, 3],
  ]) {
    for (const path of paths)
      near(
        Array.from({ length: count }, (_, i) =>
          getAt(quarterly[year][i + 1], path),
        ).reduce((a, b) => a + b, 0),
        getAt(expected, path),
      );
  }
  near(quarterly[2025][4].ns.revenue, 18.291);
  near(quarterly[2025][4].gb.revenue, 23.486);
  near(quarterly[2026][1].nci, 0.01);
  near(quarterly[2026][2].nci, -0.025);
});
test("old backups migrate without changing saved financial inputs or case identity", () => {
  const old = newCase();
  old.base.ns.revenue = 60;
  old.base.taxMode = "rate";
  old.base.taxRate = 21;
  delete old.setup;
  const migrated = parseBackup(JSON.stringify({ version: 1, cases: [old] }))[0];
  const { setup, ...financial } = migrated;
  assert.deepEqual(financial, old);
  assert.deepEqual(Object.values(setup), Array(6).fill(false));
  assert.deepEqual(calculate(migrated), calculate(old));
});
test("review flags persist through backups but never affect financial comparisons", () => {
  const a = newCase(),
    b = clone(a);
  b.setup.baseline = true;
  b.setup.valuation = true;
  assert.deepEqual(differences(a, b), []);
  assert.deepEqual(calculate(a), calculate(b));
  assert.deepEqual(
    parseBackup(JSON.stringify({ version: 1, cases: [b] }))[0].setup,
    b.setup,
  );
  b.setup.ns = "yes";
  assert.throws(() => validateCase(b));
});

test("post-offering defaults reconcile to the prospectus without the underwriter option", () => {
  const s = POST_OFFERING;
  near(s.preOffering + s.issued, 96.478311);
  near(
    s.basic + s.options + s.serviceRSUs + s.performanceRSUs + s.warrants,
    103.479311,
  );
  near(s.excludedUnderwriterOption / s.issued, 0.15);
  const c = newCase();
  near(c.base.basic, s.basic);
  near(c.base.diluted, s.diluted);
  near(calculate(c)[2026].eps, calculate(c)[2026].common / s.basic);
  c.base.ns.revenue = 120;
  const r = calculate(c)[2026];
  assert.ok(r.common > 0);
  near(r.eps, r.common / s.diluted);
  assert.match(formula(c, calculate(c), "", "diluted", 2026), /103\.48m/);
});
test("changing 2026 share counts preserves operating results and future inputs; today's valuation follows section 5", () => {
  const old = newCase();
  old.base.basic = 76.787;
  old.base.diluted = 76.787;
  const restored = parseBackup(JSON.stringify({ version: 1, cases: [old] }))[0];
  // Today's valuation shares follow section 5's FY2026E counts.
  assert.equal(restored.valuation.current.basic, 76.787);
  assert.equal(restored.valuation.current.fullyDiluted, 76.787);
  assert.deepEqual(restored.base, old.base);
  assert.deepEqual(restored.forecast, old.forecast);
  const updated = clone(restored);
  updated.base.basic = POST_OFFERING.basic;
  updated.base.diluted = POST_OFFERING.diluted;
  const A = calculate(old),
    B = calculate(updated);
  for (const key of ["revenue", "gp", "opex", "op", "pretax", "net", "common"])
    near(A[2026][key], B[2026][key]);
  assert.notEqual(A[2026].eps, B[2026].eps);
  assert.deepEqual(A[2027], B[2027]);
  assert.deepEqual(A[2028], B[2028]);
  assert.deepEqual(old.valuation.target, updated.valuation.target);
  const relinked = linkShares(updated);
  assert.equal(relinked.valuation.current.basic, POST_OFFERING.basic);
  assert.equal(relinked.valuation.current.fullyDiluted, POST_OFFERING.diluted);
});

test("old cases follow the previous close by default", () => {
  const c = newCase();
  delete c.valuation.quoteAuto;
  const [back] = parseBackup(JSON.stringify({ version: 1, cases: [c] }));
  assert.equal(back.valuation.quoteAuto, true);
  const manual = newCase();
  manual.valuation.quoteAuto = false;
  const [kept] = parseBackup(JSON.stringify({ version: 1, cases: [manual] }));
  assert.equal(kept.valuation.quoteAuto, false);
});

test("metric notes round-trip through backups and old backups gain empty notes", () => {
  const c = newCase("Notes case");
  c.notes["baseline-ns-revenue"] =
    "Management guided to mid-single-digit growth.";
  const [back] = parseBackup(JSON.stringify({ version: 1, cases: [c] }));
  assert.equal(
    back.notes["baseline-ns-revenue"],
    c.notes["baseline-ns-revenue"],
  );
  const old = newCase("Old");
  delete old.notes;
  const [migrated] = parseBackup(JSON.stringify({ version: 1, cases: [old] }));
  assert.ok(migrated.notes["baseline-combined-revenue"].includes("$160–164M"));
  // A case whose notes were edited keeps exactly those notes.
  assert.equal(Object.keys(back.notes).length, Object.keys(c.notes).length);
  const bad = newCase("Bad");
  bad.notes["baseline-ns-revenue"] = 42;
  assert.throws(() =>
    parseBackup(JSON.stringify({ version: 1, cases: [bad] })),
  );
});

test("revenue multiples use the EV bridge and today's market value", () => {
  const c = newCase(),
    v = c.valuation;
  v.metric = "revenue";
  v.base = "ev";
  v.multiple = 2;
  v.year = 2027;
  const r = calculate(c)[2027],
    cap = v.current,
    out = valueCase(c);
  near(out.ev, r.revenue * 2);
  near(
    out.equity,
    r.revenue * 2 - (cap.debt + cap.nci + cap.preferred - cap.cash),
  );
  near(out.price, out.equity / cap.fullyDiluted);
  const m = marketToday(v);
  near(m.marketCap, v.quote * cap.fullyDiluted);
  near(m.ev, m.marketCap + cap.debt + cap.nci - cap.cash);
  near(
    impliedMultiple(r, { metric: "revenue", base: "ev" }, v),
    m.ev / r.revenue,
  );
});
test("old valuation settings upgrade to post-offering capital without losing choices", () => {
  const c = newCase();
  c.valuation = {
    ...c.valuation,
    metric: "ev",
    multiple: 12,
    current: {
      ...c.valuation.current,
      date: "2026-09-30",
      cash: 22.106,
      debt: 65,
      basic: 77.728311,
      fullyDiluted: 84.729311,
    },
  };
  c.valuation.quote = null;
  c.valuation.quoteDate = "";
  delete c.valuation.base;
  delete c.valuation.future;
  delete c.valuation.grid;
  const [up] = parseBackup(JSON.stringify({ version: 1, cases: [c] }));
  assert.equal(up.valuation.base, "ev");
  assert.equal(up.valuation.multiple, 12);
  assert.equal(up.valuation.future.metric, "ev");
  assert.equal(up.valuation.current.debt, 50);
  assert.equal(up.valuation.quote, 2.01);
  near(up.valuation.current.cash, 33.706);
  const edited = newCase();
  edited.valuation.current.cash = 40;
  const [kept] = parseBackup(JSON.stringify({ version: 1, cases: [edited] }));
  assert.equal(kept.valuation.current.cash, 40);
});

test("sum of the parts values each business, subtracts capitalised G&A, then bridges to price", () => {
  const c = newCase(),
    v = c.valuation;
  v.mode = "sotp";
  v.sotp = {
    year: 2028,
    ns: { metric: "revenue", multiple: 3 },
    gb: { metric: "profit", multiple: 10 },
    corporateMultiple: 8,
  };
  const r = calculate(c)[2028],
    cap = v.current,
    out = valueCase(c);
  const ev = r.ns.revenue * 3 + r.gb.profit * 10 - r.corporate * 8;
  near(out.ev, ev);
  near(out.equity, ev - (cap.debt + cap.nci + cap.preferred - cap.cash));
  if (out.price !== null) near(out.price, out.equity / cap.fullyDiluted);
  near(valueCase(c, v, 2027).pick.year, 2027);
});

test("EBITDA is operating income plus D&A, and older cases gain D&A", () => {
  const c = newCase(),
    r = calculate(c);
  for (const y of [2025, 2026, 2027, 2028])
    near(r[y].ebitda, r[y].op + r[y].da);
  near(r[2025].da, 3.465);
  const v = c.valuation;
  v.metric = "ebitda";
  v.base = "ev";
  v.year = 2028;
  v.multiple = 10;
  const out = valueCase(c);
  near(out.ev, r[2028].ebitda * 10);
  const old = newCase();
  delete old.base.da;
  delete old.forecast[2027].da;
  delete old.forecast[2028].da;
  delete old.valuation.grid.ebitda;
  const [up] = parseBackup(JSON.stringify({ version: 1, cases: [old] }));
  assert.equal(up.base.da, c.base.da);
  assert.equal(up.forecast[2027].da, c.forecast[2027].da);
  assert.ok(up.valuation.grid.ebitda > 0);
});
