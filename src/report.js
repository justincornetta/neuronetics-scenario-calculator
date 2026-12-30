// What the PDF of a case says: plain sections, tables and notes with every
// figure already formatted. No drawing here (see modelPdf.js).
import {
  YEARS,
  SOTP_METRICS,
  VALUATION_METRICS,
  baselineQuarter,
  calculate,
  consolidatedRows,
  costMethod,
  format,
  getAt,
  marketToday,
  seed,
  segment,
  segmentRows,
  shareRows,
  valueCase,
  valuePick,
  valueSotp,
} from "./model.js";
import {
  combinedValue,
  forecastYoy,
  fwdYears,
  metricWord,
  segNames,
  signedPct,
  sotpSteps,
  usesAdjustment,
  valuationSteps,
  yearLabel,
  yoyChange,
  yoyText,
} from "./present.js";
import { FY2026_GUIDANCE, guidanceRead } from "./guidance.js";
import quarterly from "./quarterly.json" with { type: "json" };

const TOTALS = ["gp", "opex", "profit", "op", "net", "common", "eps"];
const labelOf = (rows, key) => rows.find((r) => r[0] === key)[1];
const day = (iso) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

// The baseline rows, in the page's order: Greenbrook, NeuroStar, Consolidated.
function baselineGroups(results) {
  const plain = (k) => ({ path: k, label: labelOf(consolidatedRows, k) });
  const combined = (k) => ({
    path: `combined.${k}`,
    key: k,
    label: labelOf(consolidatedRows, k),
  });
  return [
    ...["gb", "ns"].map((s) => ({
      name: segNames[s],
      rows: ["revenue", "cogs", "gp", "margin", "sga", "rd", "profit"].map(
        (k) => ({
          path: `${s}.${k}`,
          key: k,
          scope: s,
          label: labelOf(segmentRows, k),
        }),
      ),
    })),
    {
      name: "Consolidated",
      rows: [
        ...["revenue", "cogs", "gp", "margin"].map(combined),
        plain("corporate"),
        ...(usesAdjustment(results) ? [plain("adjustment")] : []),
        ...["opex", "op", "opMargin"].map(combined),
        plain("da"),
        ...["ebitda", "ebitdaMargin"].map(combined),
        ...["interest", "debtLoss", "other", "tax", "nci"].map(plain),
      ],
    },
  ];
}

function baselineTable(c, results) {
  const ytd = seed.nineMonths,
    q4 = Object.fromEntries(
      ["corporate", "adjustment", "da", "interest", "debtLoss", "other", "tax"]
        .concat("nci")
        .map((k) => [k, (results[2026][k] ?? 0) - (ytd[k] ?? 0)]),
    );
  q4.ns = baselineQuarter(c, "ns");
  q4.gb = baselineQuarter(c, "gb");
  const rows = [];
  for (const group of baselineGroups(results)) {
    rows.push({ group: group.name });
    for (const g of group.rows) {
      const { key, scope: s } = g;
      const value = (raw) =>
        s
          ? segment(raw[s])[key]
          : key
            ? combinedValue(raw, key)
            : getAt(raw, g.path);
      const unit = /margin$/i.test(key || "") ? "pct" : "money";
      const byMargin = s && costMethod(c, 2026, s).mode === "margin";
      const input = !s
        ? !key
        : key === "margin"
          ? byMargin && q4[s].revenue > 0
          : key === "cogs"
            ? !byMargin
            : !["gp", "profit"].includes(key);
      const vals = [results[2025], ytd, q4, results[2026]].map(value);
      const yoy = (cur, prev) => ({
        text: yoyText(yoyChange(cur, prev, key)) ?? "–",
        muted: true,
      });
      rows.push({
        label: g.label,
        total: TOTALS.includes(key),
        cells: [
          { text: format(vals[0], unit) },
          { text: format(vals[1], unit) },
          { text: format(vals[2], unit), input },
          yoy(vals[2], value(quarterly[2025][4])),
          { text: format(vals[3], unit) },
          yoy(vals[3], vals[0]),
        ],
      });
    }
  }
  return {
    columns: [
      "$m",
      "FY2025",
      "Q1–Q3 2026",
      "Q4 2026E",
      "YoY",
      "FY2026E",
      "YoY",
    ],
    rows,
  };
}

// A year table (FY2025–FY2028E) with each figure's YoY change beneath it.
function yearTable(c, results, rows, first, scope, isInput) {
  return {
    columns: [first, ...YEARS.map(yearLabel)],
    rows: rows.map(([key, label, , unit]) => ({
      label,
      total: TOTALS.includes(key),
      cells: YEARS.map((y) => {
        const yoy = yoyText(forecastYoy(scope, key, unit, y, results));
        return {
          text: format(
            getAt(scope ? results[y][scope] : results[y], key),
            unit,
          ),
          sub: yoy && `${yoy} YoY`,
          input: isInput(key, y),
        };
      }),
    })),
  };
}

function valuation(c, results) {
  const v = c.valuation,
    out = valueCase(c),
    pick = out.pick;
  let method, note, steps;
  if (v.mode === "sotp") {
    const parts = ["ns", "gb"].map(
      (s) =>
        `${segNames[s]} at ${v.sotp[s].multiple}× ${SOTP_METRICS[v.sotp[s].metric].label.toLowerCase()}`,
    );
    method = `Sum of the parts · ${yearLabel(pick.year)}`;
    note = `Values each business separately: ${parts.join(" and ")}.`;
    steps = {
      lines: sotpSteps(
        valueSotp(results[pick.year], v.sotp, v.current, v.shareBasis),
        v.sotp,
        v.current,
      ),
      reason: out.reason,
    };
  } else {
    const future = v.mode === "future";
    const framing = `${pick.multiple}× ${yearLabel(pick.year)} ${metricWord(VALUATION_METRICS[pick.metric].label)}`;
    method = `${framing}${future ? " · discounted" : ""}`;
    note = future
      ? `Values the company at the end of ${pick.year} at ${framing}, then discounts back to ${day(v.asOf)} at a ${format(v.discount, "pct")} required return.`
      : `Applies a multiple to a forecast year, with no discounting: ${framing}.`;
    steps = valuationSteps(
      results[pick.year],
      pick,
      out,
      future ? v.target : v.current,
      future
        ? {
            future,
            rate: v.discount,
            years: out.years,
            present: out.present,
          }
        : {},
    );
  }
  return { method, note, steps, price: out.present, upside: out.upside };
}

function caseNotes(c, results) {
  const wanted = [];
  for (const group of baselineGroups(results))
    for (const g of group.rows)
      wanted.push([
        `baseline-${g.path.replace(/\./g, "-")}`,
        `2026 baseline · ${group.name} · ${g.label}`,
      ]);
  const forecast = (scope, name, rows) => {
    for (const [key, label] of rows)
      wanted.push([
        `forecast-${scope}-${key.replace(".", "-")}`,
        `${name} · ${label}`,
      ]);
  };
  forecast("ns", "NeuroStar", segmentRows);
  forecast("gb", "Greenbrook", segmentRows);
  forecast("company", "Consolidated", consolidatedRows);
  forecast("company", "Earnings per share", shareRows);
  return wanted
    .map(([key, label]) => ({ label, text: (c.notes?.[key] || "").trim() }))
    .filter((n) => n.text);
}

export function modelReport(c, now = new Date()) {
  const results = calculate(c),
    v = c.valuation,
    cap = v.current,
    today = marketToday(v),
    value = valuation(c, results),
    shareLabel =
      v.shareBasis === "basic" ? "Basic shares" : "Fully diluted shares";
  const priceIn = (y) =>
    y < (v.mode === "future" ? 2027 : 2026) ? null : valueCase(c, v, y).present;
  const summaryRow = (label, get, unit, total) => ({
    label,
    total,
    cells: YEARS.map((y) => ({ text: format(get(results[y]), unit) })),
  });
  const segmentInput = (s) => (key, y) => {
    if (y < 2027) return false;
    const byMargin = costMethod(c, y, s).mode === "margin";
    return key === "margin"
      ? byMargin
      : key === "cogs"
        ? !byMargin
        : ["revenue", "sga", "rd"].includes(key);
  };
  const companyInput = (key, y) =>
    y > 2026 &&
    [
      "corporate",
      "adjustment",
      "da",
      "interest",
      "debtLoss",
      "other",
      "tax",
      "nci",
    ].includes(key);
  const taxRates = [2027, 2028].filter((y) => c.forecast[y].taxMode === "rate");
  return {
    name: c.name,
    date: now.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    stats: [
      {
        label: "Implied share price",
        value: format(value.price, "price"),
        sub: value.method,
      },
      {
        label: "Current share price",
        value: v.quote > 0 ? format(v.quote, "price") : "Not set",
        sub: v.quote > 0 && v.quoteDate ? `Close on ${day(v.quoteDate)}` : "",
      },
      {
        label: "Implied change",
        value: value.upside === null ? "N/M" : signedPct(value.upside),
        sub: "Implied vs current price",
      },
    ],
    summary: {
      columns: ["$m, except per share", ...YEARS.map(yearLabel)],
      rows: [
        summaryRow("NeuroStar revenues", (r) => r.ns.revenue),
        summaryRow("Greenbrook revenues", (r) => r.gb.revenue),
        {
          ...summaryRow("Total revenues", (r) => r.revenue, "money", true),
          cells: YEARS.map((y) => {
            const yoy = yoyText(
              forecastYoy("", "revenue", "money", y, results),
            );
            return {
              text: format(results[y].revenue),
              sub: yoy && `${yoy} YoY`,
            };
          }),
        },
        summaryRow("Gross margin", (r) => r.margin, "pct"),
        summaryRow("Total operating expenses", (r) => r.opex),
        summaryRow("Income (loss) from operations", (r) => r.op, "money", true),
        summaryRow("EBITDA", (r) => r.ebitda),
        summaryRow("Net income (loss) to stockholders", (r) => r.common),
        summaryRow("Diluted earnings per share", (r) => r.eps, "eps"),
        {
          label: "Implied share price",
          total: true,
          cells: YEARS.map((y) => ({
            text: y === 2025 ? "–" : format(priceIn(y), "price"),
          })),
        },
      ],
    },
    guidance: {
      columns: ["FY2026", "This model", "Company range", "Position"],
      rows: FY2026_GUIDANCE.map((g) => {
        const read = guidanceRead(g.get(results[2026]), g);
        return {
          label: g.label,
          cells: [
            { text: read.caseText },
            { text: g.rangeLabel },
            { text: read.statusLabel },
          ],
        };
      }),
    },
    baseline: baselineTable(c, results),
    ns: yearTable(c, results, segmentRows, "$m", "ns", segmentInput("ns")),
    gb: yearTable(c, results, segmentRows, "$m", "gb", segmentInput("gb")),
    combined: yearTable(
      c,
      results,
      consolidatedRows.filter(
        ([k]) => k !== "adjustment" || usesAdjustment(results),
      ),
      "$m",
      "",
      companyInput,
    ),
    taxNote: taxRates.length
      ? `Income tax uses ${taxRates.map((y) => `${format(c.forecast[y].taxRate, "pct")} of positive pretax profit in ${yearLabel(y)}`).join(" and ")}.`
      : "",
    shares: yearTable(
      c,
      results,
      shareRows,
      "Shares in m, EPS in $",
      "",
      (key, y) => y > 2025 && ["basic", "diluted"].includes(key),
    ),
    market: [
      {
        label: `Share price${v.quoteDate ? `, close on ${day(v.quoteDate)}` : ""}`,
        value: v.quote > 0 ? format(v.quote, "price") : "Not set",
        input: true,
      },
      {
        op: "×",
        label: shareLabel,
        value: format(today.shares, "shares"),
        input: true,
      },
      {
        op: "=",
        label: "Market cap",
        value: format(today.marketCap),
        total: true,
      },
      {
        op: "+",
        label: "Debt (principal)",
        value: format(cap.debt),
        input: true,
      },
      {
        op: "+",
        label: "Minority interest",
        value: format(cap.nci),
        input: true,
      },
      { op: "−", label: "Cash", value: format(cap.cash), input: true },
      {
        op: "=",
        label: "Enterprise value",
        value: format(today.ev),
        total: true,
      },
    ],
    method: value,
    grid: {
      columns: ["Framework", "Multiple", ...fwdYears.map(yearLabel)],
      rows: Object.entries(VALUATION_METRICS).map(([k, metric]) => ({
        label:
          k === "pe"
            ? "P/E on EPS"
            : `${metric.base === "ev" ? "EV" : "Market cap"} / ${metricWord(metric.label)}`,
        cells: [
          { text: `${v.grid[k]}×`, input: true },
          ...fwdYears.map((y) => {
            const { price } = valuePick(
              results[y],
              { metric: k, base: metric.base, multiple: v.grid[k], year: y },
              cap,
              v.shareBasis,
            );
            return {
              text: format(price, "price"),
              sub:
                price !== null && v.quote > 0
                  ? `${signedPct((price / v.quote - 1) * 100)} vs today`
                  : null,
            };
          }),
        ],
      })),
    },
    gridNote: `Forward multiples, not discounted, on ${shareLabel.toLowerCase()}.`,
    notes: caseNotes(c, results),
  };
}

// "Neuronetics model - Base case - 2026-12-29.pdf"
export function pdfFileName(name, now = new Date()) {
  const safe = name
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
  return `Neuronetics model - ${safe || "Case"} - ${stamp}.pdf`;
}
