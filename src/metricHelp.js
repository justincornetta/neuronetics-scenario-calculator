// Plain-language help for each metric, grounded in Neuronetics' own filings:
// 2025 Form 10-K (segment note 22, income taxes note 19) and the
// September 2026 Form 10-Q (business overview, notes 20 and 21).
// Keys are "<segment>.<metric>" for segment rows, or the metric key alone.
// Format: `what` = one short sentence; `points` = a few short bullets.

const SEGMENT_NOTE = "Source: 2025 Form 10-K, segment note.";
const Q3 = "Source: September 2026 Form 10-Q.";

export const metricHelp = {
  "ns.revenue": {
    what: "Sales by the NeuroStar device business.",
    points: [
      "TMS systems sold or leased to clinics.",
      "Treatment sessions clinics buy per patient treatment.",
      "Service, warranties and clinic support.",
    ],
    source: Q3,
  },
  "gb.revenue": {
    what: "Patient revenue from Greenbrook’s treatment centers.",
    points: [
      "TMS therapy and SPRAVATO® treatment.",
      "Owned since Dec 9, 2024, so 2025 is the first full year.",
    ],
    source: Q3,
  },
  "ns.cogs": {
    what: "Costs directly tied to NeuroStar’s sales.",
    points: ["The cost of the systems, treatment sessions and service sold."],
    source: SEGMENT_NOTE,
  },
  "gb.cogs": {
    what: "Costs of delivering care at the treatment centers.",
    points: ["Mostly fixed: center, clinical staff and treatment costs."],
    source: SEGMENT_NOTE,
  },
  gp: {
    what: "Revenues minus cost of revenues.",
    points: ["One of management’s two main measures of each business."],
    source: SEGMENT_NOTE,
  },
  margin: {
    what: "Gross profit as a % of revenues.",
    points: [
      "NeuroStar runs far higher than Greenbrook: devices cost less per sales dollar than clinics.",
    ],
  },
  sga: {
    what: "Selling, general and admin costs charged to this business.",
    points: [
      "Its own sales, marketing and administration.",
      "Company-wide overhead sits in Unallocated G&A instead.",
    ],
    source: SEGMENT_NOTE,
  },
  rd: {
    what: "R&D spending charged to this business.",
    points: ["Almost all NeuroStar; Greenbrook’s is tiny."],
    source: SEGMENT_NOTE,
  },
  opex: {
    what: "This business’s SG&A plus R&D.",
    points: ["Excludes company-wide overhead (Unallocated G&A)."],
  },
  profit: {
    what: "Gross profit minus this business’s SG&A and R&D.",
    points: [
      "The company’s own measure of each business.",
      "Before Unallocated G&A, interest and taxes.",
    ],
    source: SEGMENT_NOTE,
  },
  revenue: {
    what: "Total sales: NeuroStar + Greenbrook.",
    points: ["No sales between the two businesses to remove."],
    source: SEGMENT_NOTE,
  },
  cogs: {
    what: "Total cost of revenues for both businesses.",
  },
  "ns.opex": {
    what: "NeuroStar’s SG&A plus R&D.",
    points: ["Excludes company-wide overhead."],
  },
  "gb.opex": {
    what: "Greenbrook’s SG&A plus R&D.",
    points: ["Excludes company-wide overhead."],
  },
  corporate: {
    what: "Company-wide costs not charged to either business.",
    points: [
      "Executive team, accounting, IT, legal, HR, Board fees.",
      "Can include litigation and deal costs.",
    ],
    source: SEGMENT_NOTE,
  },
  adjustment: {
    what: "A spare model line, not a company figure. Usually zero.",
    points: [
      "Reported totals already add up without it.",
      "Use only to test a one-off cost (+) or saving (−).",
    ],
  },
  opexTotal: {
    what: "All operating costs: both businesses plus Unallocated G&A.",
  },
  op: {
    what: "Gross profit minus all operating costs (GAAP).",
    points: ["Before interest, debt items, other income and taxes."],
  },
  opMargin: {
    what: "Operating income as a % of revenues.",
    points: ["Negative means operating costs exceed gross profit."],
  },
  da: {
    what: "The yearly non-cash cost of equipment and intangibles, spread over their useful lives.",
    points: [
      "Already inside cost of revenues and operating expenses.",
      "Added back to operating income to get EBITDA.",
    ],
    source: "Source: Neuronetics cash-flow statements (2025 10-K; 2026 10-Qs).",
  },
  ebitda: {
    what: "Income (loss) from operations + depreciation & amortization.",
    points: [
      "Plain EBITDA: stock comp and one-offs stay in as costs.",
      "Not the company’s “adjusted EBITDA”, which also adds back stock comp, restructuring and debt-extinguishment losses.",
      "Peers use the same definition in section 7.",
    ],
  },
  ebitdaMargin: {
    what: "EBITDA as a % of revenues.",
  },
  interest: {
    what: "The cost of borrowing.",
    points: [
      "Interest on the Perceptive term loan.",
      "Includes loan fees spread over the loan’s life.",
    ],
    source: Q3,
  },
  debtLoss: {
    what: "A one-time loss when debt is repaid early.",
    points: [
      "Mainly writing off unexpensed loan fees.",
      "Not an ongoing cost; $0.54m in Q1–Q3 2026.",
    ],
    source: Q3,
  },
  other: {
    what: "Smaller items outside the main business.",
    points: [
      "Mostly interest earned on cash.",
      "2026 includes about $0.8m one-off from a payroll-tax refund (ERC).",
    ],
    source: "Source: September 2026 Form 10-Q, note 21.",
  },
  pretax: {
    what: "Operating income − interest − debt losses + other income.",
  },
  tax: {
    what: "Income taxes on profit. Neuronetics has paid none.",
    points: [
      "About $454m of past federal losses can shelter future profits.",
      "Limits may apply.",
    ],
    source: "Source: 2025 Form 10-K, income taxes note.",
  },
  net: {
    what: "Profit after taxes, before the outside partners’ share.",
  },
  nci: {
    what: "Outside partners’ share of some Greenbrook centers.",
    points: [
      "Partners own 7–49% of those centers.",
      "Their profit is subtracted; a loss is added back.",
    ],
    source: "Source: September 2026 Form 10-Q, note 20.",
  },
  common: {
    what: "Profit that belongs to Neuronetics shareholders.",
    points: ["Net income minus the outside partners’ share."],
  },
  basic: {
    what: "Shares outstanding, in millions.",
    points: ["FY2026 is a point-in-time post-offering count."],
  },
  diluted: {
    what: "Shares plus options, RSUs and warrants.",
    points: ["Excludes the underwriters’ option."],
  },
  effectiveDiluted: {
    what: "The share count used for diluted EPS.",
    points: ["Loss years use basic shares, so the loss isn’t understated."],
  },
  basicEPS: {
    what: "Shareholder profit ÷ basic shares.",
  },
  eps: {
    what: "Shareholder profit ÷ diluted shares.",
    points: ["A simplified scenario EPS, not reported GAAP EPS."],
  },
};

export function helpFor(scope, key) {
  return (
    (scope && metricHelp[`${scope}.${key}`]) ||
    (key === "opex" && !scope ? metricHelp.opexTotal : null) ||
    metricHelp[key] ||
    null
  );
}
