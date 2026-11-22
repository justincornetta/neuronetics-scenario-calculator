import seed from "./seed.json" with { type: "json" };
import { seedNotes } from "./seedNotes.js";
export { seed };
export const emptySetup = () => ({
  baseline: false,
  ns: false,
  gb: false,
  combined: false,
  shares: false,
  valuation: false,
});
export const POST_OFFERING = Object.freeze({
  date: "2026-11-12",
  preOffering: 77.728311,
  issued: 18.75,
  basic: 96.478311,
  options: 0.186,
  serviceRSUs: 4.456,
  performanceRSUs: 0.409,
  warrants: 1.95,
  diluted: 103.479311,
  excludedUnderwriterOption: 2.8125,
});
export const YEARS = [2025, 2026, 2027, 2028];
export const SOURCES = {
  prospectus:
    "https://www.sec.gov/Archives/edgar/data/1227636/000119312526457031/d97092d424b5.htm",
  workbook:
    "https://docs.google.com/spreadsheets/d/1eojnp4tJJRJo9Hvh3snCKWAtFF5Cun1V5YVZAn4gvnM/edit?gid=601",
  annual:
    "https://www.sec.gov/Archives/edgar/data/1227636/000110465926029004/stim-20251231x10k.htm",
  quarterly:
    "https://www.sec.gov/Archives/edgar/data/1227636/000110465926122380/stim-20260930x10q.htm",
  offering:
    "https://www.sec.gov/Archives/edgar/data/1227636/000119312526457099/d428716d8k.htm",
};
export const clone = (x) => structuredClone(x);
export const div = (a, b) => (b > 0 && Number.isFinite(a) ? a / b : null);
export const growth = (a, b) => (b > 0 ? (a / b - 1) * 100 : null);
export function format(n, unit = "money", digits) {
  if (n == null || !Number.isFinite(n)) return "N/M";
  const d =
    digits ??
    (unit === "eps"
      ? 3
      : unit === "price"
        ? 2
        : unit === "pct"
          ? 1
          : unit === "shares"
            ? 2
            : 2);
  const v = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
  return `${n < 0 && Math.abs(n) >= 0.5 * 10 ** -d ? "−" : ""}${["money", "eps", "price"].includes(unit) ? "$" : ""}${v}${unit === "money" ? "m" : unit === "shares" ? "m" : unit === "pct" ? "%" : ""}`;
}
export function newCase(name = "Base case") {
  return upgradeCostMethods({
    id: crypto.randomUUID(),
    name,
    setup: emptySetup(),
    notes: clone(seedNotes),
    base: clone(seed.base),
    forecast: clone(seed.forecast),
    valuation: clone(seed.valuation),
  });
}
export const costMethod = (c, y, s) =>
  c.costMethods?.[y]?.[s] || {
    mode: s === "ns" ? "margin" : "costs",
    basis: s === "ns" ? "dollars" : "growth",
  };

// Add drivers using the saved results, never the default workbook case.
export function upgradeCostMethods(c) {
  if (!c || typeof c !== "object") return c;
  if (c.costMethods) {
    const out = clone(c);
    for (const s of ["ns", "gb"]) {
      const method = out.costMethods[2026]?.[s];
      if (method && !Object.hasOwn(method, "margin"))
        method.margin = baselineQuarter(c, s).margin ?? 0;
    }
    return out;
  }
  const out = clone(c),
    results = calculate(c);
  out.costMethods = {};
  for (const y of [2026, 2027, 2028]) {
    out.costMethods[y] = {};
    for (const s of ["ns", "gb"]) {
      out.costMethods[y][s] = { ...costMethod(c, y, s) };
      if (y === 2026)
        out.costMethods[y][s].margin = baselineQuarter(c, s).margin ?? 0;
      if (y > 2026) {
        const a = out.forecast[y][s];
        a.margin ??= results[y][s].margin ?? 0;
        a.cogs = results[y][s].cogs;
        a.costGrowth ??=
          growth(results[y][s].cogs, results[y - 1][s].cogs) ?? 0;
      }
    }
  }
  return out;
}

export function baselineQuarter(c, s) {
  return segment(
    Object.fromEntries(
      ["revenue", "cogs", "sga", "rd"].map((k) => [
        k,
        c.base[s][k] - seed.nineMonths[s][k],
      ]),
    ),
  );
}

// Convert the active result when changing methods; inactive old inputs never jump back in.
export function updateCostInput(c, path, value) {
  const methodChange = path.match(
    /^costMethods\.(2026|2027|2028)\.(ns|gb)\.(mode|basis)$/,
  );
  if (methodChange) {
    const [, year, s, field] = methodChange,
      y = Number(year),
      results = calculate(c);
    const r = y === 2026 ? baselineQuarter(c, s) : results[y][s];
    if (field === "mode" && value === "margin" && r.revenue <= 0 && r.cogs > 0)
      throw Error(
        "Enter positive revenue before switching these costs to a margin.",
      );
    let next = setAt(c, path, value);
    if (y === 2026 && r.margin !== null)
      next = setAt(next, `costMethods.2026.${s}.margin`, r.margin);
    if (y > 2026) {
      const previous = results[y - 1][s].cogs;
      if (field === "basis" && value === "growth" && previous <= 0)
        throw Error(
          "Cost growth needs positive prior-year costs. Use a dollar amount.",
        );
      next = setAt(next, `forecast.${y}.${s}.margin`, r.margin ?? 0);
      next = setAt(next, `forecast.${y}.${s}.cogs`, r.cogs);
      next = setAt(
        next,
        `forecast.${y}.${s}.costGrowth`,
        growth(r.cogs, previous) ?? 0,
      );
      if (previous <= 0)
        next = setAt(next, `costMethods.${y}.${s}.basis`, "dollars");
    }
    return next;
  }
  const baseChange = path.match(/^base\.(ns|gb)\.(margin|revenue)$/);
  if (baseChange) {
    const [, s, key] = baseChange,
      q = baselineQuarter(c, s),
      ytd = seed.nineMonths[s];
    if (key === "margin")
      return setAt(
        setAt(c, `base.${s}.cogs`, ytd.cogs + q.revenue * (1 - value / 100)),
        `costMethods.2026.${s}.margin`,
        value,
      );
    let next = setAt(c, path, value);
    if (costMethod(c, 2026, s).mode === "margin") {
      const margin = q.margin ?? costMethod(c, 2026, s).margin ?? 0;
      next = setAt(
        next,
        `base.${s}.cogs`,
        ytd.cogs + (value - ytd.revenue) * (1 - margin / 100),
      );
      next = setAt(next, `costMethods.2026.${s}.margin`, margin);
    }
    return next;
  }
  return setAt(c, path, value);
}
export function segment(raw) {
  const gp = raw.revenue - raw.cogs,
    opex = raw.sga + raw.rd;
  return {
    ...raw,
    gp,
    margin: raw.revenue > 0 ? (gp / raw.revenue) * 100 : null,
    opex,
    profit: gp - opex,
    opMargin: raw.revenue > 0 ? ((gp - opex) / raw.revenue) * 100 : null,
  };
}
export function consolidate(raw) {
  const ns = segment(raw.ns),
    gb = segment(raw.gb),
    revenue = ns.revenue + gb.revenue,
    cogs = ns.cogs + gb.cogs,
    gp = revenue - cogs;
  const opex = ns.opex + gb.opex + raw.corporate + raw.adjustment,
    op = gp - opex,
    da = raw.da ?? 0,
    ebitda = op + da;
  const pretax = op - raw.interest - raw.debtLoss + raw.other;
  const tax =
    raw.taxMode === "rate"
      ? (Math.max(pretax, 0) * raw.taxRate) / 100
      : raw.tax;
  const net = pretax - tax,
    common = net - raw.nci;
  const effectiveDiluted =
    common < 0 ? raw.basic : Math.max(raw.basic, raw.diluted);
  return {
    ...raw,
    ns,
    gb,
    revenue,
    cogs,
    gp,
    margin: revenue > 0 ? (gp / revenue) * 100 : null,
    opex,
    op,
    opMargin: revenue > 0 ? (op / revenue) * 100 : null,
    da,
    ebitda,
    ebitdaMargin: revenue > 0 ? (ebitda / revenue) * 100 : null,
    pretax,
    tax,
    net,
    common,
    effectiveDiluted,
    basicEPS: div(common, raw.basic),
    eps: div(common, effectiveDiluted),
  };
}
export function calculate(c) {
  const out = { 2025: consolidate(seed.history), 2026: consolidate(c.base) };
  for (const y of [2027, 2028]) {
    const p = out[y - 1],
      f = c.forecast[y],
      raw = { ...f, corporate: p.corporate * (1 + f.corporateGrowth / 100) };
    for (const s of ["ns", "gb"]) {
      const a = f[s],
        revenue = p[s].revenue * (1 + a.revenueGrowth / 100);
      raw[s] = {
        revenue,
        cogs:
          costMethod(c, y, s).mode === "margin"
            ? revenue * (1 - a.margin / 100)
            : costMethod(c, y, s).basis === "dollars"
              ? a.cogs
              : p[s].cogs * (1 + a.costGrowth / 100),
        sga: p[s].sga * (1 + a.sgaGrowth / 100),
        rd: p[s].rd * (1 + a.rdGrowth / 100),
      };
    }
    out[y] = consolidate(raw);
  }
  return out;
}
// Valuation metrics. Keys keep their original names for saved cases:
// "ev" = operating profit, "market" = net income to common, "pe" = EPS.
export const VALUATION_METRICS = {
  revenue: { label: "Revenue", base: "ev", get: (r) => r.revenue },
  ev: { label: "Operating profit", base: "ev", get: (r) => r.op },
  ebitda: { label: "EBITDA", base: "ev", get: (r) => r.ebitda },
  market: { label: "Net income", base: "market", get: (r) => r.common },
  pe: { label: "EPS", base: "market", get: (r) => r.eps },
};
// Today's market value from the entered share price.
export function marketToday(v) {
  const cap = v.current,
    shares = cap[v.shareBasis];
  const marketCap = v.quote > 0 ? v.quote * shares : null;
  const netClaims = cap.debt + cap.nci + cap.preferred - cap.cash;
  return {
    shares,
    marketCap,
    netClaims,
    ev: marketCap === null ? null : marketCap + netClaims,
  };
}
// One framework: metric × multiple → EV or market cap → price per share.
export function valuePick(r, pick, cap, shareBasis) {
  const shares = cap[shareBasis],
    metric = VALUATION_METRICS[pick.metric],
    amount = metric.get(r),
    netClaims = cap.debt + cap.nci + cap.preferred - cap.cash;
  const out = {
    amount,
    shares,
    netClaims,
    ev: null,
    equity: null,
    price: null,
    reason: "",
    mismatch:
      pick.metric !== "pe" && pick.base !== metric.base
        ? metric.base === "ev"
          ? "Revenue, operating profit and EBITDA belong to lenders and shareholders, so they usually pair with enterprise value."
          : "Net income belongs to shareholders only, so it usually pairs with market cap."
        : "",
  };
  if (!(amount > 0)) {
    out.reason = `${metric.label} is zero or negative, so a positive multiple is not meaningful.`;
    return out;
  }
  if (!(pick.multiple > 0)) {
    out.reason = "Enter a multiple greater than zero.";
    return out;
  }
  if (pick.metric === "pe") {
    out.price = amount * pick.multiple;
    out.equity = out.price * shares;
    out.ev = out.equity + netClaims;
  } else if (pick.base === "ev") {
    out.ev = amount * pick.multiple;
    out.equity = out.ev - netClaims;
    out.price = out.equity / shares;
  } else {
    out.equity = amount * pick.multiple;
    out.ev = out.equity + netClaims;
    out.price = out.equity / shares;
  }
  if (!(shares > 0)) {
    out.reason = "Enter a share count greater than zero.";
    out.price = null;
  } else if (out.price < 0) {
    out.reason =
      "The implied company value does not cover debt and other claims, so there is no positive value per share.";
    out.price = null;
  }
  return out;
}
// The multiple today's share price implies for a pick.
export function impliedMultiple(r, pick, v) {
  const m = marketToday(v),
    amount = VALUATION_METRICS[pick.metric].get(r);
  if (!(amount > 0) || !(v.quote > 0)) return null;
  if (pick.metric === "pe") return v.quote / amount;
  return (pick.base === "ev" ? m.ev : m.marketCap) / amount;
}
export const yearsBetween = (from, to) =>
  (Date.parse(to) - Date.parse(from)) / (365.25 * 86400000);
// Headline value for a case: the forward card (mode "today") or the
// discounted card (mode "future"). `year` overrides the active card's year.
// Sum of the parts: value each business on its own multiple, subtract
// capitalised unallocated G&A, then bridge EV to a price per share.
export const SOTP_METRICS = {
  revenue: { label: "Revenue", get: (seg) => seg.revenue },
  profit: { label: "Segment profit", get: (seg) => seg.profit },
};
export function valueSotp(r, sotp, cap, shareBasis) {
  const parts = ["ns", "gb"].map((s) => {
    const amount = SOTP_METRICS[sotp[s].metric].get(r[s]);
    return { s, amount, value: amount * sotp[s].multiple };
  });
  const corporate = r.corporate + (r.adjustment || 0),
    corporateValue = corporate * sotp.corporateMultiple,
    netClaims = cap.debt + cap.nci + cap.preferred - cap.cash,
    shares = cap[shareBasis];
  const ev = parts[0].value + parts[1].value - corporateValue,
    equity = ev - netClaims;
  let price = equity / shares,
    reason = "";
  if (!(shares > 0)) {
    reason = "Enter a share count greater than zero.";
    price = null;
  } else if (!(price > 0)) {
    reason =
      "The businesses’ combined value does not cover corporate costs, debt and other claims, so there is no positive value per share.";
    price = null;
  }
  return {
    parts,
    corporate,
    corporateValue,
    netClaims,
    shares,
    ev,
    equity,
    price,
    reason,
  };
}
export function valueCase(c, settings = c.valuation, year) {
  const v = settings;
  if (v.mode === "sotp") {
    const pick = { ...v.sotp, ...(year ? { year } : {}) },
      calc = valueSotp(calculate(c)[pick.year], pick, v.current, v.shareBasis);
    return {
      ...calc,
      pick,
      years: 0,
      present: calc.price,
      upside:
        v.quote > 0 && calc.price !== null
          ? (calc.price / v.quote - 1) * 100
          : null,
    };
  }
  const future = v.mode === "future",
    pick = future
      ? { ...v.future, ...(year ? { year } : {}) }
      : {
          year: year ?? v.year,
          metric: v.metric,
          base: v.base,
          multiple: v.multiple,
        },
    r = calculate(c)[pick.year],
    calc = valuePick(r, pick, future ? v.target : v.current, v.shareBasis);
  const years = future ? yearsBetween(v.asOf, `${pick.year}-12-31`) : 0;
  let present = calc.price,
    reason = calc.reason;
  if (future) {
    if (!(years > 0)) {
      reason = "The target year must end after the valuation date.";
      present = null;
    } else if (present !== null)
      present = present / Math.pow(1 + v.discount / 100, years);
  }
  return {
    ...calc,
    pick,
    reason,
    years,
    present,
    upside:
      v.quote > 0 && present !== null ? (present / v.quote - 1) * 100 : null,
  };
}
// Fill fields added to valuation over time without changing saved choices.
// An untouched pre-offering capital snapshot is replaced with the
// post-offering estimate; edited figures are kept.
// Add depreciation & amortization (added Nov 2026) without touching other inputs.
export function upgradeDa(c) {
  if (!c || typeof c !== "object" || !c.base || !c.forecast) return c;
  const out = clone(c);
  out.base.da ??= seed.base.da;
  for (const y of [2027, 2028])
    if (out.forecast[y]) out.forecast[y].da ??= seed.forecast[y].da;
  return out;
}
// Today's valuation uses section 5's FY2026E share counts: one set of
// numbers, edited from either place. Section 5 wins when they differ.
export function linkShares(c) {
  if (!c?.base || !c.valuation?.current) return c;
  const basic = c.base.basic,
    diluted = Math.max(c.base.diluted, basic);
  if (
    c.valuation.current.basic === basic &&
    c.valuation.current.fullyDiluted === diluted
  )
    return c;
  return {
    ...c,
    valuation: {
      ...c.valuation,
      current: { ...c.valuation.current, basic, fullyDiluted: diluted },
    },
  };
}
export function upgradeValuation(c) {
  if (!c || typeof c !== "object" || !c.valuation) return c;
  const v = { ...c.valuation },
    s = seed.valuation;
  v.base ??= VALUATION_METRICS[v.metric]?.base || "market";
  v.future ??= {
    year: v.year === 2026 ? 2028 : v.year,
    metric: v.metric,
    base: v.base,
    multiple: v.multiple,
  };
  v.grid = { ...clone(s.grid), ...(v.grid || {}) };
  v.sotp ??= clone(s.sotp);
  if (v.quote === null && !v.quoteDate) {
    v.quote = s.quote;
    v.quoteDate = s.quoteDate;
  }
  const oldSnapshot = (cap) =>
    cap &&
    cap.date === "2026-09-30" &&
    cap.cash === 22.106 &&
    cap.debt === 65 &&
    cap.basic === 77.728311;
  if (oldSnapshot(v.current)) v.current = clone(s.current);
  if (
    v.target &&
    v.target.date === "2028-12-31" &&
    v.target.cash === 22.106 &&
    v.target.debt === 65 &&
    v.target.basic === 77.728311
  )
    v.target = clone(s.target);
  // Cases from before Nov 21, 2026 follow the previous close by default.
  v.quoteAuto ??= true;
  return linkShares({ ...c, valuation: v });
}
export function getAt(o, path) {
  return path.split(".").reduce((v, k) => v?.[k], o);
}
export function setAt(o, path, value) {
  const out = clone(o),
    parts = path.split(".");
  let ref = out;
  for (const p of parts.slice(0, -1)) ref = ref[p];
  ref[parts.at(-1)] = value;
  return out;
}
export function annualInput(c, y, key) {
  return y === 2026 ? c.base[key] : c.forecast[y][key];
}
export const segmentRows = [
  ["revenue", "Revenues", "Revenue from this business.", "money"],
  [
    "cogs",
    "Cost of revenues",
    "Cost of delivering products or care (cost of revenue).",
    "money",
  ],
  ["gp", "Gross profit", "Sales left after direct costs.", "money"],
  ["margin", "Gross margin", "Gross profit as a percentage of sales.", "pct"],
  [
    "sga",
    "Selling, general and administrative",
    "Direct selling, general and administrative costs (SG&A).",
    "money",
  ],
  [
    "rd",
    "Research and development",
    "Direct spending on research and development (R&D).",
    "money",
  ],
  [
    "opex",
    "Total operating expenses",
    "Selling & admin plus research spending.",
    "money",
  ],
  [
    "profit",
    "Segment profit (loss)",
    "Profit before unallocated G&A, interest and taxes.",
    "money",
  ],
];
export const consolidatedRows = [
  ["revenue", "Total revenues", "Sales from both businesses.", "money"],
  ["cogs", "Cost of revenues", "The direct costs of both businesses.", "money"],
  ["gp", "Gross profit", "Sales minus direct costs.", "money"],
  [
    "margin",
    "Gross margin",
    "The share of sales left after direct costs.",
    "pct",
  ],
  [
    "ns.opex",
    "NeuroStar operating expenses",
    "Direct SG&A plus research.",
    "money",
  ],
  [
    "gb.opex",
    "Greenbrook operating expenses",
    "Direct SG&A plus research.",
    "money",
  ],
  [
    "corporate",
    "Unallocated G&A",
    "General and administrative costs not assigned to either segment, such as corporate overhead.",
    "money",
  ],
  [
    "adjustment",
    "Reconciliation adjustment (model input)",
    "Signed adjustment to reconcile the segment and consolidated totals.",
    "money",
  ],
  [
    "opex",
    "Total operating expenses",
    "Segment costs plus unallocated G&A, counted once.",
    "money",
  ],
  [
    "op",
    "Income (loss) from operations",
    "GAAP operating income, before interest and taxes.",
    "money",
  ],
  [
    "opMargin",
    "Operating margin",
    "Income (loss) from operations as a percentage of total revenues.",
    "pct",
  ],
  [
    "da",
    "Depreciation & amortization",
    "Non-cash cost of equipment and intangibles, spread over their lives.",
    "money",
  ],
  [
    "ebitda",
    "EBITDA",
    "Income (loss) from operations plus depreciation & amortization.",
    "money",
  ],
  [
    "ebitdaMargin",
    "EBITDA margin",
    "EBITDA as a percentage of total revenues.",
    "pct",
  ],
  [
    "interest",
    "Interest expense",
    "Subtract the annual cost of borrowing, including noncash interest.",
    "money",
  ],
  [
    "debtLoss",
    "Loss on extinguishment of debt",
    "Subtract accounting losses when debt is retired or replaced.",
    "money",
  ],
  [
    "other",
    "Other income, net",
    "Add income outside the core businesses; enter a loss as negative.",
    "money",
  ],
  [
    "pretax",
    "Income (loss) before income taxes",
    "Operating profit after interest and other nonoperating items.",
    "money",
  ],
  [
    "tax",
    "Income tax expense (benefit)",
    "Subtract taxes; a negative dollar input represents a tax benefit.",
    "money",
  ],
  [
    "net",
    "Net income (loss)",
    "Profit after tax for the whole consolidated company.",
    "money",
  ],
  [
    "nci",
    "Net gain (loss) attributable to non-controlling interest",
    "Subtract noncontrolling-interest (NCI) profit; an NCI loss increases common earnings.",
    "money",
  ],
  [
    "common",
    "Net income (loss) attributable to Neuronetics stockholders",
    "Net income attributable to common shareholders.",
    "money",
  ],
];
export const shareRows = [
  [
    "basic",
    "Basic shares input",
    "Share count used for basic EPS. Reported EPS uses annual weighted-average shares.",
    "shares",
  ],
  [
    "diluted",
    "Diluted shares input",
    "Total basic plus dilutive equivalent shares, before the loss-year rule.",
    "shares",
  ],
  [
    "effectiveDiluted",
    "Shares used for diluted EPS",
    "Basic shares in loss years; otherwise at least the basic count.",
    "shares",
  ],
  [
    "basicEPS",
    "Basic earnings per share",
    "Net income for Neuronetics stockholders divided by the basic share input.",
    "eps",
  ],
  [
    "eps",
    "Diluted earnings per share",
    "Profit for common shareholders divided by effective diluted shares.",
    "eps",
  ],
];
export function formula(c, results, scope, key, y) {
  const r = results[y],
    s = scope ? r[scope] : r,
    p = results[y - 1],
    money = (v) => format(v, "money"),
    pct = (v) => format(v, "pct"),
    num = (v) => format(v, "shares");
  if (scope) {
    if (key === "gp")
      return `${money(s.revenue)} sales − ${money(s.cogs)} direct costs = ${money(s.gp)}`;
    if (key === "margin")
      return s.revenue > 0
        ? `${money(s.gp)} gross profit ÷ ${money(s.revenue)} sales = ${pct(s.margin)} gross margin`
        : "No gross margin: sales are zero.";
    if (key === "opex")
      return `${money(s.sga)} SG&A + ${money(s.rd)} research = ${money(s.opex)}`;
    if (key === "profit")
      return `${money(s.gp)} gross profit − ${money(s.opex)} operating expenses = ${money(s.profit)}. Unallocated G&A are deducted later.`;
    if (y === 2026 && key === "cogs") {
      const q = baselineQuarter(c, scope);
      return `${money(seed.nineMonths[scope].cogs)} Q1–Q3 actual costs + ${money(q.cogs)} Q4 costs = ${money(s.cogs)} FY2026 cost of revenues. ${costMethod(c, 2026, scope).mode === "margin" ? `Q4 costs = ${money(q.revenue)} Q4 revenues × (100% − ${pct(q.margin ?? costMethod(c, 2026, scope).margin)} gross margin).` : "Q4 costs use your dollar input."}`;
    }
    if (y > 2026) {
      const a = c.forecast[y][scope];
      if (key === "cogs") {
        const method = costMethod(c, y, scope);
        if (method.mode === "margin")
          return `${money(s.revenue)} revenues × (100% − ${pct(a.margin)} gross margin) = ${money(s.cogs)} cost of revenues`;
        if (method.basis === "dollars")
          return `Your ${y} cost of revenues input = ${money(s.cogs)}. Gross profit = ${money(s.revenue)} revenues − ${money(s.cogs)} costs = ${money(s.gp)}.`;
      }
      const driver = {
        revenue: "revenueGrowth",
        cogs: "costGrowth",
        sga: "sgaGrowth",
        rd: "rdGrowth",
      }[key];
      return `${money(p[scope][key])} in ${y - 1} × (1 + ${pct(a[driver])}) = ${money(s[key])}`;
    }
  } else {
    const map = {
      revenue: `${money(r.ns.revenue)} NeuroStar + ${money(r.gb.revenue)} Greenbrook = ${money(r.revenue)}`,
      cogs: `${money(r.ns.cogs)} NeuroStar + ${money(r.gb.cogs)} Greenbrook = ${money(r.cogs)}`,
      gp: `${money(r.revenue)} sales − ${money(r.cogs)} direct costs = ${money(r.gp)}`,
      margin:
        r.revenue > 0
          ? `${money(r.gp)} gross profit ÷ ${money(r.revenue)} sales = ${pct(r.margin)} gross margin`
          : "No gross margin: sales are zero.",
      "ns.opex": `${money(r.ns.sga)} SG&A + ${money(r.ns.rd)} research = ${money(r.ns.opex)}`,
      "gb.opex": `${money(r.gb.sga)} SG&A + ${money(r.gb.rd)} research = ${money(r.gb.opex)}`,
      opex: `${money(r.ns.opex)} NeuroStar + ${money(r.gb.opex)} Greenbrook + ${money(r.corporate)} unallocated G&A${r.adjustment ? ` + ${money(r.adjustment)} adjustment` : ""} = ${money(r.opex)}`,
      op: `${money(r.gp)} gross profit − ${money(r.opex)} operating expenses = ${money(r.op)}`,
      ebitda: `${money(r.op)} income (loss) from operations + ${money(r.da)} depreciation & amortization = ${money(r.ebitda)} EBITDA`,
      ebitdaMargin:
        r.revenue > 0
          ? `${money(r.ebitda)} EBITDA ÷ ${money(r.revenue)} revenues = ${pct(r.ebitdaMargin)} EBITDA margin`
          : "No EBITDA margin: revenues are zero.",
      opMargin:
        r.revenue > 0
          ? `${money(r.op)} income (loss) from operations ÷ ${money(r.revenue)} revenues = ${pct(r.opMargin)} operating margin`
          : "No operating margin: revenues are zero.",
      pretax: `${money(r.op)} operating profit − ${money(r.interest)} interest − ${money(r.debtLoss)} debt loss + ${money(r.other)} other income = ${money(r.pretax)}`,
      net: `${money(r.pretax)} pretax profit − ${money(r.tax)} taxes = ${money(r.net)}`,
      common: `${money(r.net)} consolidated net income − (${money(r.nci)}) minority owners’ profit = ${money(r.common)}`,
      effectiveDiluted:
        r.common < 0
          ? `Common earnings are negative. Use ${num(r.basic)} basic shares; exclude additional shares that would make the loss per share look smaller.`
          : `Use the larger of ${num(r.basic)} basic and ${num(r.diluted)} total diluted shares = ${num(r.effectiveDiluted)}.`,
      basicEPS: `${money(r.common)} common earnings ÷ ${num(r.basic)} basic shares = ${format(r.basicEPS, "eps")}`,
      eps: `${money(r.common)} common earnings ÷ ${num(r.effectiveDiluted)} effective diluted shares = ${format(r.eps, "eps")}`,
    };
    if (y === 2026 && ["basic", "diluted"].includes(key)) {
      const ref =
        key === "basic"
          ? "77.73m existing shares + 18.75m new shares = 96.48m"
          : "96.48m basic + 0.19m options + 4.46m service RSUs + 0.41m performance RSUs + 1.95m warrants = 103.48m";
      return `Current FY2026 input: ${num(r[key])}. Post-offering reference: ${ref}. Excludes the underwriters’ option and ungranted plan reserves. This is a point-in-time scenario input, not an annual weighted average. The diluted reference adds awards without exercise proceeds or a treasury-stock calculation.`;
    }
    if (map[key]) return map[key];
    if (key === "corporate" && y > 2026)
      return `${money(p.corporate)} in ${y - 1} × (1 + ${pct(c.forecast[y].corporateGrowth)}) = ${money(r.corporate)}`;
    if (key === "tax" && y >= 2026 && annualInput(c, y, "taxMode") === "rate")
      return `Greater of ${money(r.pretax)} and $0 × ${pct(annualInput(c, y, "taxRate"))} = ${money(r.tax)}. No automatic tax benefit in loss years.`;
  }
  const v = getAt(s, key),
    unit = ["basic", "diluted"].includes(key) ? "shares" : "money";
  if (y === 2026 && unit === "money" && !scope && key in seed.nineMonths) {
    const ytd = seed.nineMonths[key];
    return `${money(ytd)} Q1–Q3 actual + ${money(v - ytd)} Q4 estimate = ${money(v)}. Set the Q4 estimate in the 2026 Baseline.`;
  }
  return y === 2025
    ? `FY2025 annual reference: ${format(v, unit)}. From the 2025 Form 10-K (amounts converted from thousands to millions).`
    : `Editable FY${y} annual input: ${format(v, unit)}. Starts from the workbook snapshot of November 16, 2026. Changes stay in this scenario.`;
}
export function referenceGrowth(scope, driver, y, results) {
  const key = {
    revenueGrowth: "revenue",
    costGrowth: "cogs",
    sgaGrowth: "sga",
    rdGrowth: "rd",
  }[driver];
  if (driver === "margin") return results[y][scope].margin;
  const prev = y === 2025 ? seed.prior : results[y - 1];
  return growth(results[y][scope][key], prev[scope][key]);
}
export function differences(a, b) {
  const out = [];
  function walk(x, y, path) {
    for (const k of Object.keys(x)) {
      if (["id", "name", "valuation", "setup", "notes"].includes(k) && !path)
        continue;
      const p = path ? `${path}.${k}` : k;
      if (x[k] && typeof x[k] === "object") walk(x[k], y[k], p);
      else if (x[k] !== y[k]) out.push({ path: p, a: x[k], b: y[k] });
    }
  }
  walk(a, b, "");
  return out;
}
export function contributions(a, b, y) {
  const A = calculate(a)[y],
    B = calculate(b)[y],
    rows = [];
  for (const s of ["ns", "gb"])
    for (const [key, label, sign] of [
      ["revenue", "sales", 1],
      ["cogs", "direct costs", -1],
      ["sga", "SG&A", -1],
      ["rd", "research", -1],
    ])
      rows.push({
        label: `${s === "ns" ? "NeuroStar" : "Greenbrook"} ${label}`,
        delta: (B[s][key] - A[s][key]) * sign,
      });
  for (const [key, label, sign] of [
    ["corporate", "Unallocated G&A", -1],
    ["adjustment", "Reconciliation adjustment", -1],
    ["interest", "Interest", -1],
    ["debtLoss", "Debt loss", -1],
    ["other", "Other income, net", 1],
    ["tax", "Tax expense", -1],
    ["nci", "Minority owners’ profit", -1],
  ])
    if (key !== "adjustment" || A[key] || B[key])
      rows.push({ label, delta: (B[key] - A[key]) * sign });
  return rows;
}
export function validateCase(c) {
  const tmpl = newCase();
  function check(x, t, path = "") {
    if (path === ".notes") {
      // Free-text rationale per metric: { [metricId]: string }.
      if (!x || typeof x !== "object" || Array.isArray(x))
        throw Error("Missing .notes");
      const entries = Object.entries(x);
      if (entries.length > 300) throw Error("Too many notes");
      for (const [k, v] of entries)
        if (
          !/^[a-z0-9-]{1,80}$/i.test(k) ||
          typeof v !== "string" ||
          v.length > 2000
        )
          throw Error(`Invalid note ${k}`);
      return;
    }
    if (t === null || path === ".valuation.quote") {
      if (x !== null && !(typeof x === "number" && Number.isFinite(x) && x > 0))
        throw Error("Invalid optional quote");
      return;
    }
    if (typeof t === "object") {
      if (!x || typeof x !== "object" || Array.isArray(x))
        throw Error(`Missing ${path}`);
      for (const k of Object.keys(t)) check(x[k], t[k], `${path}.${k}`);
      if (Object.keys(x).some((k) => !Object.hasOwn(t, k)))
        throw Error(`Unknown field in ${path}`);
    } else if (
      typeof x !== typeof t ||
      (typeof x === "number" && (!Number.isFinite(x) || Math.abs(x) > 1e9)) ||
      (typeof x === "string" && x.length > 1000)
    )
      throw Error(`Invalid value at ${path}`);
  }
  check(c, tmpl);
  if (!c.name.trim() || c.name.length > 100)
    throw Error("Case name must contain 1–100 characters.");
  for (const y of [2026, 2027, 2028]) {
    const r = y === 2026 ? c.base : c.forecast[y];
    if (r.basic <= 0 || r.diluted < r.basic)
      throw Error(
        "Diluted shares must be at least basic shares, and both must be positive.",
      );
    if (
      !["dollars", "rate"].includes(r.taxMode) ||
      r.taxRate < 0 ||
      r.taxRate > 100
    )
      throw Error("Invalid tax settings.");
    for (const k of ["interest", "debtLoss", "da"])
      if (r[k] < 0) throw Error("Expenses must be positive.");
    for (const s of ["ns", "gb"])
      for (const [k, v] of Object.entries(r[s])) {
        if (y === 2026 && v < 0)
          throw Error("Baseline segment dollars cannot be negative.");
        if (
          y > 2026 &&
          ((k.endsWith("Growth") && v < -100) ||
            (k === "margin" && v > 100) ||
            (k === "cogs" && v < 0))
        )
          throw Error("Invalid segment assumption.");
      }
    for (const s of ["ns", "gb"]) {
      const method = costMethod(c, y, s);
      if (
        !["margin", "costs"].includes(method.mode) ||
        !["dollars", "growth"].includes(method.basis) ||
        (y === 2026 && method.margin > 100)
      )
        throw Error("Invalid cost method.");
    }
    if (
      (y === 2026 && r.corporate < 0) ||
      (y > 2026 && r.corporateGrowth < -100)
    )
      throw Error("Invalid corporate costs.");
  }
  const v = c.valuation;
  if (
    ![2026, 2027, 2028].includes(v.year) ||
    !Object.hasOwn(VALUATION_METRICS, v.metric) ||
    !["ev", "market"].includes(v.base) ||
    ![2027, 2028].includes(v.future.year) ||
    !Object.hasOwn(VALUATION_METRICS, v.future.metric) ||
    !["ev", "market"].includes(v.future.base) ||
    !(v.future.multiple > 0) ||
    Object.values(v.grid).some((x) => !(x > 0)) ||
    !["today", "future", "sotp"].includes(v.mode) ||
    ![2026, 2027, 2028].includes(v.sotp.year) ||
    ["ns", "gb"].some(
      (s) =>
        !Object.hasOwn(SOTP_METRICS, v.sotp[s].metric) ||
        !(v.sotp[s].multiple >= 0),
    ) ||
    !(v.sotp.corporateMultiple >= 0) ||
    !["basic", "fullyDiluted"].includes(v.shareBasis) ||
    v.multiple <= 0 ||
    v.discount < 0 ||
    v.discount > 100
  )
    throw Error("Invalid valuation settings.");
  for (const k of ["current", "target"]) {
    const cap = v[k];
    for (const f of [
      "cash",
      "debt",
      "nci",
      "preferred",
      "basic",
      "fullyDiluted",
    ])
      if (cap[f] < 0) throw Error("Capital inputs cannot be negative.");
    if (cap.basic <= 0 || cap.fullyDiluted < cap.basic)
      throw Error("Invalid valuation shares.");
    if (!Number.isFinite(Date.parse(cap.date)))
      throw Error("Invalid capital date.");
  }
  for (const k of ["asOf", "targetDate"])
    if (!Number.isFinite(Date.parse(v[k])))
      throw Error("Invalid valuation date.");
  if (v.quote !== null && !Number.isFinite(Date.parse(v.quoteDate)))
    throw Error("A reference quote needs a date.");
  return c;
}
export function parseBackup(text) {
  const d = JSON.parse(text);
  if (
    d.version !== 1 ||
    !Array.isArray(d.cases) ||
    d.cases.length < 1 ||
    d.cases.length > 50
  )
    throw Error("Choose a calculator backup with 1–50 cases.");
  d.cases = d.cases.map((c) =>
    c &&
    typeof c === "object" &&
    !Array.isArray(c) &&
    !Object.hasOwn(c, "setup")
      ? { ...c, setup: emptySetup() }
      : c,
  );
  // Pre-fill starter notes for cases that have none yet (all blank counts).
  d.cases = d.cases.map((c) =>
    c &&
    typeof c === "object" &&
    !Array.isArray(c) &&
    (!Object.hasOwn(c, "notes") ||
      (c.notes &&
        typeof c.notes === "object" &&
        Object.values(c.notes).every((v) => !v)))
      ? { ...c, notes: clone(seedNotes) }
      : c,
  );
  d.cases = d.cases
    .map(upgradeCostMethods)
    .map(upgradeDa)
    .map(upgradeValuation);
  d.cases.forEach(validateCase);
  if (new Set(d.cases.map((c) => c.id)).size !== d.cases.length)
    throw Error("Duplicate case IDs.");
  return d.cases;
}
