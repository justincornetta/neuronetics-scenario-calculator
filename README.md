# Neuronetics scenario calculator

A browser-local scenario workspace based on the approved guided layout (option 2). Model NeuroStar and Greenbrook separately, trace their combined earnings, and apply valuation multiples. The existing investment workbook is a read-only source; this app has no spreadsheet write integration.

## Run and verify

Node 22+ recommended. From this directory:

```sh
npm ci
npm run verify
npm run test:sites
npm run dev -- --host 127.0.0.1 --port 4178 --strictPort
```

The verified local preview is http://127.0.0.1:4178/. `verify` runs lint, financial model tests and the production build. No browser automation runner is installed; local UI QA uses the Codex in-app browser. See `design-qa.md` for evidence and tested workflows.

## Using the calculator

1. Review the FY2026 starting point. Enter annual amounts, or use fixed reported nine-month figures plus your Q4 estimate. Share averages are separate annual inputs.
2. Change each business's FY2027 and FY2028 assumptions. FY2028 compounds from the same case's FY2027 results.
3. Hover or focus a result and click its label or year value. The row opens to show the actual numbers in its calculation. Click again to close it. The year tabs let you inspect the FY2025 historical reference too.
4. Review combined earnings, taxes and shares, then choose a valuation method and multiple. Distinguish a forward-multiple value today from a future target discounted to today.
5. Duplicate and name a case, change assumptions, and compare both forecast years. Match valuation settings to isolate operating changes. The profit bridge reconciles the difference in common earnings.
6. Export a JSON backup. Cases are saved in this browser only, not in your GitHub account or the source workbook. Import adds cases without replacing existing ones. Removing a case has an immediate Undo action; backups provide longer-term recovery.

Dollar amounts and shares use millions, except EPS and price. Inputs and results display rounded values; calculations preserve full precision. Expand formulas for more digits. Editing an input replaces its full stored value with the entered number.

## Sources and financial conventions

- [Reference workbook](https://docs.google.com/spreadsheets/d/1eojnp4tJJRJo9Hvh3snCKWAtFF5Cun1V5YVZAn4gvnM/edit?gid=601): read November 16, 2026. `workbook-reference.json` records the relevant annual source rows. `src/seed.json` contains the annual baseline and derived forecast drivers.
- [FY2025 Form 10-K](https://www.sec.gov/Archives/edgar/data/1227636/000110465926029004/stim-20251231x10k.htm): historical FY2025 metrics and recast FY2024 segment comparisons. The company reports segment profit before unallocated corporate G&A; the app calls it **segment operating profit**, rather than asserting that each segment reports a standalone GAAP operating-income measure.
- [September 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/1227636/000110465926122380/stim-20260930x10q.htm): nine-month figures, capital snapshot, and segment definitions. The 2025 annual and 2026 nine-month disclosures report no intersegment transactions.
- [November offering 8-K](https://www.sec.gov/Archives/edgar/data/1227636/000119312526457099/d428716d8k.htm): describes expected closing. This app does not assume closing, option exercise or subsequent debt repayment. Its default capital snapshot predates that offering. Update the editable cash, debt and valuation shares before treating them as current.

Historical FY2025 values are not editable. Revenue totals $149.157m, operating loss is $31.436m, and common shareholder loss is $38.998m. EPS is recalculated from the disclosed annual earnings and share counts, so its precision differs from rounded reported EPS. FY2025 Greenbrook growth reflects acquisition timing, not an organic comparison.

NeuroStar direct costs equal sales × (1 − gross margin). Greenbrook direct costs grow independently from the prior year's costs. Each segment subtracts direct SG&A and R&D; consolidated earnings subtract unallocated corporate G&A once. The explicit signed adjustment defaults to zero because annual operating totals reconcile. Other income is added; interest, debt-retirement losses, taxes and positive NCI earnings are subtracted. Negative NCI earnings increase profit attributable to common shareholders.

Tax defaults preserve the workbook's annual dollar amounts. Optional rate mode taxes positive annual pretax income only and does not create an automatic loss benefit; it can differ from quarterly tax calculations. Forecast average basic and diluted shares are clearly labeled workbook assumptions. Loss-year diluted EPS uses basic shares; profitable years use at least basic shares. This is simplified EPS, without security-specific numerator/conversion calculations.

Valuation uses separate dated share counts. P/E multiplies diluted EPS directly. EV/operating profit applies the multiple, adds unrestricted cash and subtracts debt principal, NCI and preferred claims, then divides by valuation shares. Market value/common earnings multiplies common earnings and divides by valuation shares. Negative earnings or negative residual common equity yield N/M. Discounting uses actual elapsed days / 365.25. The optional quote is entered by the user and requires a date.

The 2025 fully diluted reference sums issued shares and disclosed awards without exercise proceeds. The 2026 capital seed similarly combines 77.728311m issued shares (October 28) with disclosed warrants, options and RSUs, totaling 84.729311m. These are illustrative valuation counts, not GAAP diluted weighted averages. NCI book equity is a proxy, not verified market value. Restricted cash and lease liabilities are excluded; operating profit is unadjusted. Future capital figures are explicit assumptions, not a cash-flow forecast.

## Implementation and status

React + Vite frontend, pure calculations in `src/model.js`, browser local storage and validated JSON backup import. No live market-price feed, accounts, server-side storage or workbook synchronization. Fonts are locally bundled from the approved Personal brand kit. Standard icons use Phosphor.

The private repository is [justincornetta/neuronetics-scenario-calculator](https://github.com/justincornetta/neuronetics-scenario-calculator). The repo was created at Justin's request; code remains locally committed until publishing approval, as required by the workspace build standard. No deployment or PR has been opened.
