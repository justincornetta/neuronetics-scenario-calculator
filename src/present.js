// How the model's figures are worded and laid out, shared by the page and the
// PDF so both always show the same numbers.
import {
  YEARS,
  SOTP_METRICS,
  VALUATION_METRICS,
  format,
  getAt,
  seed,
  segment,
} from "./model.js";

export const segNames = { ns: "NeuroStar", gb: "Greenbrook" };
export const yearLabel = (y) => `FY${y}${y > 2025 ? "E" : ""}`;
// The reconciliation adjustment is a hidden model line: segment costs plus
// Unallocated G&A already equal reported operating expenses, so it is zero.
// Show it only if a saved case actually uses it.
export function usesAdjustment(results) {
  return YEARS.some((y) => Math.abs(results[y]?.adjustment ?? 0) > 1e-9);
}
// Combined NeuroStar + Greenbrook figure from a period's segment data.
export function combinedValue(raw, key) {
  const a = segment(raw.ns),
    b = segment(raw.gb);
  const revenue = a.revenue + b.revenue,
    cogs = a.cogs + b.cogs,
    gp = revenue - cogs,
    opex = a.opex + b.opex + (raw.corporate ?? 0) + (raw.adjustment ?? 0),
    op = gp - opex,
    da = raw.da ?? 0,
    ebitda = op + da;
  return {
    revenue,
    cogs,
    gp,
    margin: revenue > 0 ? (gp / revenue) * 100 : null,
    opex,
    op,
    opMargin: revenue > 0 ? (op / revenue) * 100 : null,
    ebitda,
    ebitdaMargin: revenue > 0 ? (ebitda / revenue) * 100 : null,
  }[key];
}
// FY2024 reference for FY2025 YoY. Greenbrook was owned only from
// Dec 9, 2024, so any FY2024 figure that includes it is not comparable.
export function priorValue(scope, key) {
  if (scope === "gb") return { nm: true };
  if (scope === "ns") return segment(seed.prior.ns)[key];
  if (key === "corporate") return seed.prior.corporate;
  if (key === "da") return seed.prior.da;
  if (
    [
      "revenue",
      "cogs",
      "gp",
      "margin",
      "ns.opex",
      "gb.opex",
      "opex",
      "op",
      "opMargin",
      "ebitda",
      "ebitdaMargin",
    ].includes(key)
  )
    return { nm: true };
  return undefined;
}
export function forecastYoy(scope, key, unit, y, results) {
  const at = (yr) => getAt(scope ? results[yr][scope] : results[yr], key);
  const prev = y === 2025 ? priorValue(scope, key) : at(y - 1);
  if (prev && typeof prev === "object") return prev;
  return yoyChange(at(y), prev, unit === "pct" ? "margin" : key);
}
export function yoyChange(cur, prev, key) {
  if (!Number.isFinite(cur) || !Number.isFinite(prev)) return null;
  if (["margin", "opMargin", "ebitdaMargin"].includes(key))
    return { pts: cur - prev };
  if (prev === 0) return cur === 0 ? null : { nm: true };
  if ((prev < 0 && cur > 0) || (prev > 0 && cur < 0)) return { nm: true };
  return { pct: ((cur - prev) / Math.abs(prev)) * 100 };
}
// Lower-case a metric name for running text, keeping acronyms (EBITDA, EPS).
export const metricWord = (label) =>
  /^[A-Z]+$/.test(label) ? label : label.toLowerCase();
export const signedPct = (n) => `${n > 0.05 ? "+" : ""}${format(n, "pct")}`;
export const fwdYears = [2026, 2027, 2028];
// Step-by-step lines from a metric to a price (and value today). For the PDF,
// `input` marks an amount the user sets and `inputText` the part of a label.
export function valuationSteps(r, pick, calc, cap, extra = {}) {
  const metric = VALUATION_METRICS[pick.metric],
    unit = pick.metric === "pe" ? "eps" : "money";
  const lines = [
    {
      label: `${metric.label} · ${yearLabel(pick.year)}`,
      value: format(calc.amount, unit),
    },
    { op: "×", label: "Multiple", value: `${pick.multiple}×`, input: true },
  ];
  if (calc.reason) return { lines, reason: calc.reason };
  if (pick.metric === "pe")
    lines.push({
      op: "=",
      label: "Price per share",
      value: format(calc.price, "price"),
      total: true,
    });
  else {
    lines.push({
      op: "=",
      label: pick.base === "ev" ? "Enterprise value" : "Market cap",
      value: format(pick.base === "ev" ? calc.ev : calc.equity),
      total: true,
    });
    if (pick.base === "ev")
      lines.push(
        { op: "−", label: "Debt", value: format(cap.debt), input: true },
        {
          op: "−",
          label: "Minority interest",
          value: format(cap.nci),
          input: true,
        },
        ...(cap.preferred
          ? [
              {
                op: "−",
                label: "Preferred",
                value: format(cap.preferred),
                input: true,
              },
            ]
          : []),
        { op: "+", label: "Cash", value: format(cap.cash), input: true },
        {
          op: "=",
          label: "Equity value",
          value: format(calc.equity),
          total: true,
        },
      );
    lines.push(
      {
        op: "÷",
        label: "Shares",
        value: format(calc.shares, "shares"),
        input: true,
      },
      {
        op: "=",
        label: extra.future ? "Price at target date" : "Price per share",
        value: format(calc.price, "price"),
        total: true,
      },
    );
  }
  if (extra.future)
    lines.push(
      {
        op: "÷",
        label: `(1 + ${format(extra.rate, "pct")})^${extra.years.toFixed(2)} years`,
        inputText: format(extra.rate, "pct"),
        value: format(
          Math.pow(1 + extra.rate / 100, extra.years),
          "multiple",
          3,
        ).replace("$", ""),
      },
      {
        op: "=",
        label: "Value today",
        value: format(extra.present, "price"),
        total: true,
      },
    );
  return { lines };
}
// "+4.2%", "+1.3 pp" or "N/M"; null when there is nothing to compare.
export function yoyText(change) {
  if (!change) return null;
  const sign = (v) => (v > 0.05 ? "+" : "");
  return change.nm
    ? "N/M"
    : change.pts !== undefined
      ? `${sign(change.pts)}${format(change.pts, "pct").replace("%", "")} pp`
      : `${sign(change.pct)}${format(change.pct, "pct")}`;
}
// The same step lines for the sum of the parts.
export function sotpSteps(sotp, pick, cap) {
  return [
    ...sotp.parts.map((p, i) => ({
      op: i ? "+" : "",
      label: `${segNames[p.s]} ${SOTP_METRICS[pick[p.s].metric].label.toLowerCase()} ${format(p.amount)} × ${pick[p.s].multiple}`,
      inputText: `× ${pick[p.s].multiple}`,
      value: format(p.value),
    })),
    {
      op: "−",
      label: `Unallocated G&A ${format(sotp.corporate)} × ${pick.corporateMultiple}`,
      inputText: `× ${pick.corporateMultiple}`,
      value: format(sotp.corporateValue),
    },
    { op: "=", label: "Enterprise value", value: format(sotp.ev), total: true },
    { op: "−", label: "Debt", value: format(cap.debt), input: true },
    {
      op: "−",
      label: "Minority interest",
      value: format(cap.nci),
      input: true,
    },
    { op: "+", label: "Cash", value: format(cap.cash), input: true },
    { op: "=", label: "Equity value", value: format(sotp.equity), total: true },
    {
      op: "÷",
      label: "Shares",
      value: format(sotp.shares, "shares"),
      input: true,
    },
    {
      op: "=",
      label: "Price per share",
      value: format(sotp.price, "price"),
      total: true,
    },
  ];
}
