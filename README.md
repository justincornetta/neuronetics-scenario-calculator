# Neuronetics scenario calculator

A scenario workspace for Neuronetics (STIM) based on the approved guided layout (option 2). Model NeuroStar and Greenbrook separately, trace their combined earnings, and apply valuation multiples. The existing investment workbook is a read-only source; this app has no spreadsheet write integration.

## Accounts and saving

Open https://neuronetics-scenario-calculator.vercel.app and sign in with your email and password. Accounts are invite-only: the owner creates a single-use invite link (valid 7 days) and sends it personally. Joining asks for an email, a username and a password (8+ characters). The username is your public display name; your email is visible only to you and the owner.

Your scenarios save to your account automatically and are private to you unless you publish one (see **Community** below). **Forgot your password?** on the sign-in screen sends a reset link by email. **Download backup** still saves every case in a dated JSON file, and **Restore backup** adds cases from a file without replacing existing ones.

Builds without `VITE_ENABLE_CLOUD=true` (for example a plain local `npm run dev`) run in browser-only mode: no sign-in, and scenarios save in that browser only.

## Community

**Publish to Community** (under the summary numbers) shares the selected case with every member. You choose how your name shows (your username or a different name), an optional Base / Bull / Bear label and an optional note for viewers. A published case is live: members see your saved edits as you make them, and deleting the case unpublishes it. **Publish settings** lets you hide it for a while or unpublish it.

**Community targets** (the button under the section menu) lists shared cases grouped by the name they are shown under, most recently updated first, with a community median row on top. Pick FY2026E, FY2027E or FY2028E to compare revenue, operating income, EPS and implied price (each case's own valuation method). **View** opens the full model read-only: every calculation still expands, but nothing can be edited, downloaded or copied into your own workspace.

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

1. Follow the nine steps under **Steps to build your model**. Each step links to its section. **Additional instructions** below them cover naming a model, creating a new one and seeing Community targets. Older cases and backups keep their saved check flags unused; they never affect results.
2. Complete the FY2026 starting point by editing Q4. One table shows FY2025 actuals and your FY2026 total. Click the + beside FY2025 or Q4 2026E to expand that year's historical quarters. Each Q4 and FY2026 figure shows its YoY change, each Q4 input has its own $m / % YoY toggle for entering growth from Q4 2025 (where Q4 2025 was positive), and each business ends with a read-only Segment profit (loss) row; only Q4 2026 is editable. Full-year 2026 is fixed Q1–Q3 actuals plus your Q4 estimate. Share inputs are set separately in section 5; they are never added across quarters.
3. Change each business's FY2027 and FY2028 assumptions in its single table. Enter revenue, costs, SG&A and R&D in $m or % YoY; the $ / % toggle on Cost of revenues switches FY2027–FY2028 between cost and gross-margin inputs. FY2028 compounds from the same case's FY2027 results. Every value shows its YoY change, and each row has an optional note.
4. Hover or focus a result and click its label or year value. The row opens to show the actual numbers in its calculation. Click again to close it. The year tabs let you inspect the FY2025 historical reference too.
5. Review combined earnings, taxes and shares, then choose a valuation method and multiple. Distinguish a forward-multiple value today from a future target discounted to today.
6. Click the case name at the top to rename it. Icon buttons beside it (labels on hover) are New blank case, Duplicate, Sharing settings and Delete case (with a confirmation and undo); the arrow beside the name switches cases. The side-by-side Compare view was removed on Nov 21, 2026.
7. Signed-in cases save automatically; a banner appears only if a save fails. Download / Restore backup appear only in browser-only mode.
8. Section 8 asks Private or Share with Community; sharing lets you hide your name, your row notes, or every number except the target price (enforced by the server). The owner reaches **Invites** through **Account → Invite people** to create single-use invite links. Copy and send a link yourself; the app sends no invite email. Each member has a separate private workspace.

Dollar amounts and shares use millions, except EPS and price. Inputs, results and calculation disclosures display rounded values; calculations preserve full precision internally. Editing an input replaces its full stored value with the entered number.

## EBITDA

EBITDA is plain EBITDA: income (loss) from operations plus depreciation & amortization (D&A), with stock-based compensation and one-off items kept as costs. Neuronetics D&A comes from its cash-flow statements (FY2025 $3.465m; Q1–Q3 2026 $2.216m) and is an editable consolidated input; peers in section 7 use the same definition, not company-defined adjusted EBITDA.

## Sources and financial conventions

- [Reference workbook](https://docs.google.com/spreadsheets/d/1eojnp4tJJRJo9Hvh3snCKWAtFF5Cun1V5YVZAn4gvnM/edit?gid=601): read November 16, 2026. `workbook-reference.json` records the relevant annual source rows. `src/seed.json` contains the annual baseline and derived forecast drivers.
- [FY2025 Form 10-K](https://www.sec.gov/Archives/edgar/data/1227636/000110465926029004/stim-20251231x10k.htm): historical FY2025 metrics and recast FY2024 segment comparisons. The company reports segment profit before unallocated corporate G&A; the app calls it **Segment profit (loss)**, following the segment note, rather than asserting a standalone GAAP operating-income measure.
- [September 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/1227636/000110465926122380/stim-20260930x10q.htm): nine-month figures, capital snapshot, and segment definitions. The 2025 annual and 2026 nine-month disclosures report no intersegment transactions.
- [November offering 8-K](https://www.sec.gov/Archives/edgar/data/1227636/000119312526457099/d428716d8k.htm): describes expected closing. The FY2026 EPS inputs assume the base offering closes, as requested below. The separate valuation capital snapshot predates that offering; it does not assume option exercise or subsequent debt repayment. Update the editable cash, debt and valuation shares before treating them as current.

`src/quarterly.json` contains Q1–Q4 2025 and Q1–Q3 2026 historical flows in millions. It was extracted from the existing read-only research data in `../neuronetics-model-20261108/data.json` and checked against the [June 2026 10-Q](https://www.sec.gov/Archives/edgar/data/1227636/000110465926094078/stim-20260630x10q.htm), September 2026 10-Q and 2025 10-K. Segment history uses the recast basis; Q1 segment flows equal the six-month disclosures minus Q2. Q4 2025 equals full-year 2025 minus Q1–Q3 (the research file’s `2025Q4` slot is an annual total, not a standalone quarter). NCI equals consolidated net income minus parent net income. Tax equals pretax income minus consolidated net income; the disclosed periods have zero tax. The adjustment reconciles reported operating expenses with the sum of segment SG&A/R&D plus corporate costs. Automated tests reconcile every historical baseline row to its annual or nine-month reference.

Q4 entries update the stored annual baseline without rounding previously saved values. In tax-rate mode, the baseline displays calculated annual tax less reported nine-month tax; entering a Q4 tax dollar amount switches FY2026 to dollar tax mode. Old version-1 backups migrate by adding unchecked setup flags while keeping all original financial inputs, identity and valuation settings unchanged. The prominent sources section was removed at the owner’s request; source details remain in inline disclosures and this README.

Historical FY2025 values are not editable. Revenue totals $149.157m, operating loss is $31.436m, and common shareholder loss is $38.998m. EPS is recalculated from the disclosed annual earnings and share counts, so its precision differs from rounded reported EPS. FY2025 Greenbrook growth reflects acquisition timing, not an organic comparison.

Both businesses offer Cost of revenues or Gross margin in the Q4 baseline (a $ / % toggle on each Cost of revenues row) and independently in FY2027/FY2028. NeuroStar defaults to margin; Greenbrook defaults to costs. Forecast cost mode supports a dollar amount or annual growth; Greenbrook retains the workbook's existing cost-growth default. Switching methods converts the current calculated result without changing earnings. Dollar cost inputs stay fixed when revenue changes; growth inputs compound from prior-year costs.

In margin mode, costs = revenues × (1 − margin / 100). In either mode, gross profit = revenues − costs, and gross margin = gross profit / revenues × 100. Q4 margin applies only to Q4 revenues; annual costs add Q1–Q3 actuals and Q4 costs. Annual margin is recalculated from annual gross profit and revenue, never averaged across quarters. Margin assumptions persist through temporary zero Q4 revenue, while displayed zero-revenue margin is N/M. Positive costs with zero revenue cannot be converted to a meaningful margin; enter revenue first. Negative margins are allowed when costs exceed sales. Baseline and segment result disclosures show actual scenario amounts.

Old backups are upgraded from their own saved values, preserving IDs, original inputs and financial results. Added inactive drivers and costMethods preferences are saved in new backups; no workbook edits or default-case replacement occurs. Each segment subtracts direct SG&A and R&D; consolidated earnings subtract unallocated corporate G&A once. The explicit signed adjustment defaults to zero because annual operating totals reconcile, and it is hidden from the interface unless a case has a non-zero value. Other income is added; interest, debt-retirement losses, taxes and positive NCI earnings are subtracted. Negative NCI earnings increase profit attributable to common shareholders.

Tax defaults preserve the workbook's annual dollar amounts. Optional rate mode taxes positive annual pretax income only and does not create an automatic loss benefit; it can differ from quarterly tax calculations. FY2027 and FY2028 average basic and diluted shares remain editable workbook assumptions. FY2026 uses the explicitly labeled post-offering scenario convention below. Loss-year diluted EPS uses basic shares; profitable years use at least basic shares. This is simplified EPS, without security-specific numerator/conversion calculations.

### FY2026 post-offering share convention

At the owner’s request, new cases default to 96.478311m basic shares and 103.479311m fully diluted scenario shares. The active saved Base case received these two changes through the UI; all other saved financial inputs remained identical. Existing backups and other saved cases are not silently overwritten.

The [November 12, 2026 prospectus](https://www.sec.gov/Archives/edgar/data/1227636/000119312526457031/d97092d424b5.htm) gives 77.728311m existing shares plus 18.750000m offered shares = 96.478311m after the base offering. The fully diluted estimate adds 0.186000m options, 4.456000m service RSUs, 0.409000m performance RSUs and 1.950000m warrants = 103.479311m. It excludes the 2.812500m-share underwriters’ option (15%, not 10%) and ungranted plan reserves. This is a simple award sum without exercise proceeds, treasury-stock calculations or security-specific numerator adjustments, assuming the base offering closes and no subsequent share changes.

These are point-in-time inputs for scenario EPS, not FY2026 annual weighted-average shares or a verified GAAP diluted EPS denominator. The UI explains the distinction and keeps the inputs editable. Loss-year diluted EPS still uses basic shares. FY2027/FY2028 share inputs and all valuation-date capital inputs remain independent; the offering update does not propagate to them.

The baseline is grouped Greenbrook, NeuroStar, Consolidated. Labels follow the income statement and segment note, including Revenues, Cost of revenues, SG&A and Unallocated G&A. The model retains segment SG&A rather than inventing an allocation between the consolidated statement’s separate sales/marketing and general/administrative lines. Plain-language definitions remain under result labels and in expandable calculations.

Valuation uses separate dated share counts. P/E multiplies diluted EPS directly. EV/operating profit applies the multiple, adds unrestricted cash and subtracts debt principal, NCI and preferred claims, then divides by valuation shares. Market value/common earnings multiplies common earnings and divides by valuation shares. Negative earnings or negative residual common equity yield N/M. Discounting uses actual elapsed days / 365.25. The optional quote is entered by the user and requires a date.

The 2025 fully diluted reference sums issued shares and disclosed awards without exercise proceeds. The 2026 capital seed similarly combines 77.728311m issued shares (October 28) with disclosed warrants, options and RSUs, totaling 84.729311m. These are illustrative valuation counts, not GAAP diluted weighted averages. NCI book equity is a proxy, not verified market value. Restricted cash and lease liabilities are excluded; operating profit is unadjusted. Future capital figures are explicit assumptions, not a cash-flow forecast.

## Implementation and status

React + Vite frontend, pure calculations in `src/model.js`, account rules in `src/accounts.js`. Signed-in workspaces are stored in Supabase through the `scenario-api` Edge Function, which validates every save with the same model code. Live since November 18, 2026: invite-only email + password accounts, private autosaved workspaces, and password-reset emails sent through Resend from `no-reply@mail.justincornetta.com`. Read-only share links and one-time recovery codes were retired. Community publishing (Phase 3) is built in `src/community.js`, `src/Community.jsx` and migration `20261121120000_community_publishing.sql`; see CLOUD-SETUP.md for its rollout. No live market-price feed or workbook synchronization. Fonts are locally bundled from the approved Personal brand kit. Standard icons use Phosphor.

See [CHECKPOINT.md](CHECKPOINT.md) for the latest status and [CLOUD-SETUP.md](CLOUD-SETUP.md) for rollout steps and live test records.

## Hosted calculator

Vercel Hobby serves the frontend from `main`; Supabase Free project `vnrsnssftgatproudqiv` (personal organization) stores accounts and scenarios. No paid upgrade is enabled. Free projects may pause after inactivity, so keep periodic JSON backups. Scenarios are not stored in GitHub or written to the reference workbook.

## How changes ship

The private repository is [justincornetta/neuronetics-scenario-calculator](https://github.com/justincornetta/neuronetics-scenario-calculator). From November 21, 2026, every change goes on its own branch and through a pull request into `main`; nothing is pushed straight to `main`. Merging a pull request deploys the site, so run `npm run verify` before asking for review. Database migrations and `scenario-api` deploys are separate steps listed in the pull request and need the owner's go-ahead.
