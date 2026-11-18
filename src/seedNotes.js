// Starter notes for the 2026 Baseline, pre-filled into new cases and into
// existing cases that have no notes yet. Sources: Q3 2026 results release
// and 10-Q (Nov 4, 2026); Q3 2026 earnings call (Nov 4, 2026), as recorded
// in the Notion Research Log and STIM Model Research pages. "Implied" figures
// are this calculator's arithmetic: guidance less reported Q1–Q3 2026.
// Keys match the baseline note ids: baseline-<row path with dots as dashes>.

export const seedNotes = {
  "baseline-combined-revenue":
    "Guidance (Q3 call, Nov 4, 2026): FY2026 revenue $160–164M, reiterated. Q1–Q3 actual is $118.0M, so the guide implies Q4 revenue of about $42.0–46.0M (Q3 was $42.0M).",
  "baseline-combined-margin":
    "Guidance (Q3 call): FY2026 gross margin raised to 49–50% (from 48–50%). Q1–Q3 ran 50.2%, so the guide implies a Q4 gross margin of about 45.5–49.4%, below Q3’s 52.2%. Mix (more Greenbrook) drives part of this.",
  "baseline-combined-opex":
    "Guidance (Q3 call): FY2026 operating expenses cut to $92.5–95.5M (ex-stock comp $89–92M), from $95–100M. Q1–Q3 actual is $69.2M, so the guide implies Q4 opex of about $23.3–26.3M.",
  "baseline-combined-op":
    "Q3 2026 was the first operating profit: $0.5M, vs a $7.3M loss in Q3 2025 and a $1.5M loss in Q2 2026. CFO: targeting “limited to no net cash utilization from operating and investing in the second half of the year.”",
  "baseline-gb-revenue":
    "Q3 Greenbrook revenue +20.1% YoY to $26.2M. Management: growth is “a combination of revenue cycle management and… growth in Spravato” (double-digit Spravato growth, not quantified). Clinic count flat at 93; Spravato offered at 84. Occupancy “as low as 25%… and as high as 75%.” Greenbrook reps going from 20 to 28 by Q1 2027.",
  "baseline-gb-cogs":
    "Clinic costs are mostly fixed (“direct center and patient care/treatment costs, regional employee compensation and depreciation”). Research fit (inference): roughly $6.2M a quarter fixed plus about 40 cents per revenue dollar.",
  "baseline-gb-margin":
    "Q3 call: “most of the margin improvement was better revenue cycle management. More so than mix,” and “most of these changes are quite durable.” GM was 36.7% in Q2 and 37.1% in Q3 2026; Q4 2025 was 33.2%. Research base case (inference): about 35–36% for Q4 2026, with a seasonal dip each Q1.",
  "baseline-gb-sga":
    "Direct SG&A has been roughly flat (9M 2026 $22.0M vs $22.4M). Extra Greenbrook reps are funded from consumer ads: “We do not expect any incremental cost.” The 9M 2026 decline included a one-off favorable bad-debt adjustment.",
  "baseline-ns-revenue":
    "Q3 NeuroStar revenue +1.8% YoY to $15.8M on record system unit sales: “over half of all of our units sold in Q3 were capital or lease units.” Treatment session revenue was “down versus last year, which was expected.”",
  "baseline-corporate":
    "Q3 2026 included about $0.7M of one-off severance and retention for the departing chief legal officer. Excluding stock comp, unallocated G&A runs about $6.5–7.0M a quarter; Q4 2025 was $8.6M, lifted by year-end retention RSUs (research inference).",
  "baseline-interest":
    "Interest on the Perceptive term loan, including non-cash interest. Neuronetics prepaid $5M of principal in Q1 2026 (Perceptive fifth amendment). Q3 2026 interest was $2.14M.",
  "baseline-debtLoss":
    "The $0.54M in Q1 2026 came from the $5M partial repayment to Perceptive. Non-recurring; nothing disclosed for Q4.",
  "baseline-other":
    "Q1–Q3 2026 includes about $0.8M net from Greenbrook’s Employee Retention Credit (after the $1.1M paid to Madryn and $0.3M of fees). That is a one-off; ongoing other income is mostly interest on cash.",
  "baseline-tax":
    "No income tax reported: about $454M of federal net operating losses (end of 2025) with a full valuation allowance.",
};
