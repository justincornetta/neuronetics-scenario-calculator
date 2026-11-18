// Plain-language help for each metric, grounded in Neuronetics' own filings:
// 2025 Form 10-K (segment note 22, income taxes note 19) and the
// September 2026 Form 10-Q (business overview, notes 20 and 21).
// Keys are "<segment>.<metric>" for segment rows, or the metric key alone.

const SEGMENT_NOTE = "Source: 2025 Form 10-K, segment note.";

export const metricHelp = {
  "ns.revenue": {
    what: "Sales by the NeuroStar business (called the “medical device” segment before 2026).",
    includes:
      "NeuroStar TMS system sales and leases, the treatment sessions clinics buy each time they treat a patient, service and repair, clinic collaboration services, other support services and extended warranties.",
    source: "Source: September 2026 Form 10-Q, business overview.",
  },
  "gb.revenue": {
    what: "Patient revenue from Greenbrook’s TMS treatment centers (called the “clinic services” segment before 2026).",
    includes:
      "TMS therapy and SPRAVATO® treatment delivered at the centers. Neuronetics acquired Greenbrook on December 9, 2024, so 2025 is its first full year in the results.",
    source: "Source: September 2026 Form 10-Q, business overview.",
  },
  "ns.cogs": {
    what: "Costs directly tied to NeuroStar’s sales.",
    includes:
      "The cost of the systems, treatment sessions and service it sells. The company reports this as the segment’s directly attributable cost of revenues.",
    source: SEGMENT_NOTE,
  },
  "gb.cogs": {
    what: "Costs of delivering care at Greenbrook’s treatment centers.",
    includes:
      "The company reports this as the segment’s directly attributable cost of revenues, such as the clinical costs of providing treatment.",
    source: SEGMENT_NOTE,
  },
  gp: {
    what: "Revenues minus cost of revenues: what is left from sales after the direct cost of providing them.",
    includes:
      "Management uses segment gross profit as one of its two main measures of each business.",
    source: SEGMENT_NOTE,
  },
  margin: {
    what: "Gross profit as a percentage of revenues: how many cents of each sales dollar remain after direct costs.",
    includes:
      "NeuroStar’s margin is much higher than Greenbrook’s because selling devices and treatment sessions costs less per dollar than running clinics.",
  },
  sga: {
    what: "Selling, general and administrative costs the company charges directly to this business.",
    includes:
      "For example, the business’s sales and marketing teams and its own administration. Company-wide overhead is not included here; it sits in Unallocated G&A.",
    source: SEGMENT_NOTE,
  },
  rd: {
    what: "Research and development spending directly attributable to this business.",
    includes:
      "Almost all of it is NeuroStar (product development and clinical work). Greenbrook’s R&D is very small.",
    source: SEGMENT_NOTE,
  },
  opex: {
    what: "This business’s direct operating costs: its SG&A plus its R&D.",
    includes: "Excludes company-wide overhead (Unallocated G&A).",
  },
  profit: {
    what: "The company’s own measure of each business: gross profit minus that business’s direct SG&A and R&D.",
    includes:
      "It is before company-wide overhead (Unallocated G&A), interest and taxes. Add the two segments, subtract Unallocated G&A, and you get the company’s operating income.",
    source: SEGMENT_NOTE,
  },
  revenue: {
    what: "Total sales for the whole company: NeuroStar plus Greenbrook.",
    includes:
      "The filings report no sales between the two businesses, so nothing needs to be removed.",
    source: SEGMENT_NOTE,
  },
  cogs: {
    what: "Total cost of revenues for both businesses.",
  },
  "ns.opex": {
    what: "NeuroStar’s direct SG&A plus R&D.",
    includes: "Excludes company-wide overhead.",
  },
  "gb.opex": {
    what: "Greenbrook’s direct SG&A plus R&D.",
    includes: "Excludes company-wide overhead.",
  },
  corporate: {
    what: "Company-wide costs that are not charged to either business.",
    includes:
      "Executive management, corporate accounting, IT, legal, human resources and Board fees. It can also include litigation and merger- or acquisition-related costs.",
    source: SEGMENT_NOTE,
  },
  adjustment: {
    what: "A spare line in this model, not a company figure. Leave it at zero unless you need it.",
    includes:
      "The segment costs plus Unallocated G&A already add up exactly to the company’s reported operating expenses, so nothing is needed to make the totals match. Use it only to test a one-off cost (enter a positive number) or saving (enter a negative number) that no other line captures, such as a restructuring charge.",
  },
  opexTotal: {
    what: "All operating costs: both businesses’ SG&A and R&D plus Unallocated G&A, counted once.",
  },
  op: {
    what: "Income (loss) from operations: the company’s GAAP operating result.",
    includes:
      "Gross profit minus all operating expenses, including Unallocated G&A. Before interest, debt items, other income and taxes.",
  },
  opMargin: {
    what: "Income (loss) from operations as a percentage of revenues: how many cents of each sales dollar are left after all operating costs.",
    includes:
      "A negative margin means operating costs exceed gross profit. It is before interest, debt items, other income and taxes.",
  },
  interest: {
    what: "The cost of the company’s borrowing.",
    includes:
      "Interest on its term loan from Perceptive, including non-cash interest such as loan fees spread over the life of the loan.",
    source: "Source: September 2026 Form 10-Q.",
  },
  debtLoss: {
    what: "A one-time accounting loss when debt is repaid or changed early.",
    includes:
      "Usually writing off loan fees that had not yet been expensed, plus any exit fees. It reduces profit but is not an ongoing cost. The first nine months of 2026 include $0.54m.",
    source: "Source: September 2026 Form 10-Q.",
  },
  other: {
    what: "Smaller items outside the main business, shown as income.",
    includes:
      "For example, interest earned on cash. In 2026 it includes about $0.8m net from Greenbrook’s Employee Retention Credit (a government payroll-tax refund) after the share paid to Madryn and professional fees.",
    source: "Source: September 2026 Form 10-Q, note 21.",
  },
  pretax: {
    what: "Profit before income taxes: operating income minus interest and debt losses, plus other income.",
  },
  tax: {
    what: "Income taxes on profit.",
    includes:
      "Neuronetics has reported no income tax: it has large past losses (about $454m of federal net operating losses at the end of 2025) that can shelter future profits, subject to limits. Its tax assets carry a full valuation allowance.",
    source: "Source: 2025 Form 10-K, income taxes note.",
  },
  net: {
    what: "Profit for the whole company after taxes, before splitting off the outside partners’ share.",
  },
  nci: {
    what: "The share of profit or loss belonging to outside partners in some Greenbrook treatment centers.",
    includes:
      "Neuronetics controls these centers but partners own 7% to 49% of them. The company reports 100% of their results, then subtracts the partners’ share. If the partners’ share is a loss, it is added back to shareholder profit.",
    source: "Source: September 2026 Form 10-Q, note 20.",
  },
  common: {
    what: "Shareholder profit: net income that belongs to Neuronetics’ common shareholders.",
    includes:
      "Consolidated net income minus the outside partners’ share (noncontrolling interest).",
  },
  basic: {
    what: "Shares outstanding, in millions, used to spread profit across each share.",
    includes:
      "For FY2026 this is a point-in-time post-offering count, not the annual weighted average the company will report.",
  },
  diluted: {
    what: "Shares outstanding plus shares that could be issued from options, restricted stock units and warrants.",
    includes: "Excludes the underwriters’ option and unused plan reserves.",
  },
  effectiveDiluted: {
    what: "The share count actually used for diluted EPS.",
    includes:
      "In a loss year, extra shares would make the loss per share look smaller, so basic shares are used instead.",
  },
  basicEPS: {
    what: "Shareholder profit divided by basic shares.",
  },
  eps: {
    what: "Earnings per share: shareholder profit divided by diluted shares.",
    includes:
      "This is a simplified scenario EPS, not the company’s reported GAAP figure.",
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
