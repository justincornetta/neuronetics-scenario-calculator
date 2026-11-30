import { format } from "./model.js";

// FY2026 company guidance from the Q3 2026 results release and earnings
// call, November 4, 2026 (the same figures as the seeded baseline notes).
// A range is inclusive. The $89–92m figure excludes stock compensation;
// this model keeps that cost in operating expenses, so it is not a target.
export const GUIDANCE_SOURCE =
  "Neuronetics Q3 2026 results release and earnings call, November 4, 2026.";

export const FY2026_GUIDANCE = [
  {
    id: "revenue",
    label: "Revenue",
    noun: "revenue",
    unit: "money",
    low: 160,
    high: 164,
    rangeLabel: "$160–164m",
    get: (year) => year.revenue,
    points: [
      "Reiterated on November 4, 2026.",
      "FY2026 in this case is reported Q1–Q3 plus the Q4 estimate.",
    ],
  },
  {
    id: "margin",
    label: "Gross margin",
    noun: "gross margin",
    unit: "pct",
    low: 49,
    high: 50,
    rangeLabel: "49–50%",
    get: (year) => year.margin,
    points: [
      "Raised that day to 49–50%, from 48–50%.",
      "Full-year margin is annual gross profit divided by annual revenue.",
    ],
  },
  {
    id: "opex",
    label: "Operating expenses",
    noun: "operating expenses",
    unit: "money",
    low: 92.5,
    high: 95.5,
    rangeLabel: "$92.5–95.5m",
    get: (year) => year.opex,
    points: [
      "Cut that day to $92.5–95.5m, from $95–100m.",
      "Includes stock compensation. The company also said $89–92m excluding stock compensation; this model keeps that cost in, so it is not compared with $89–92m.",
      "Here, operating expenses are NeuroStar and Greenbrook SG&A and R&D, plus unallocated G&A.",
    ],
  },
];

const STATUS_WORD = { below: "Below", within: "Within", above: "Above" };

// Same rounding the tables show, so a figure that displays on the boundary
// counts as inside the range.
export function displayedNumber(n, unit) {
  const text = format(n, unit);
  if (text === "N/M") return null;
  const negative = text.startsWith("−");
  const num = Number(text.replace(/[^0-9.]/g, ""));
  return negative ? -num : num;
}

export function guidanceRead(value, guide) {
  const caseText = format(value, guide.unit);
  const shown = displayedNumber(value, guide.unit);
  const low = displayedNumber(guide.low, guide.unit);
  const high = displayedNumber(guide.high, guide.unit);
  if (shown == null || low == null || high == null) {
    return {
      status: "nm",
      caseText,
      shown: null,
      low,
      high,
      mark: null,
      statusLabel: "N/M",
      phrase: `Not meaningful vs ${guide.rangeLabel}`,
    };
  }
  const status = shown < low ? "below" : shown > high ? "above" : "within";
  const span = high - low;
  let mark = 50;
  if (shown < low) mark = 0;
  else if (shown > high) mark = 100;
  else if (span > 0) mark = 12 + ((shown - low) / span) * 76;
  return {
    status,
    caseText,
    shown,
    low,
    high,
    mark,
    statusLabel: STATUS_WORD[status],
    phrase: `${STATUS_WORD[status]} · ${guide.rangeLabel}`,
  };
}

export function guidanceHelp(read, guide) {
  const lowText = format(guide.low, guide.unit);
  const highText = format(guide.high, guide.unit);
  const place = { below: "below", within: "within", above: "above" }[
    read.status
  ];
  const what =
    read.status === "nm"
      ? `FY2026 ${guide.noun} is not meaningful, so it is not compared with the company range of ${lowText}–${highText}.`
      : `This case's FY2026 ${guide.noun} is ${read.caseText}, ${place} the company range of ${lowText}–${highText}.`;
  return { what, points: guide.points, source: GUIDANCE_SOURCE };
}
