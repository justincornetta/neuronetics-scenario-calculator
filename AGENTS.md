# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Approved product decisions

- Justin selected option 2, the guided workspace. Preserve the warm Personal brand palette, segment input/result tables, summary bar and section navigation. The later annotation below replaces the explanation rail.
- Keep financial language approachable. Expand/hide calculations by clicking or keyboard-activating a result; hover/focus reveals the affordance. Explanations must contain actual scenario numbers, not generic definitions alone.
- Show read-only FY2025 reference metrics beside editable FY2026 and separate FY2027/FY2028 assumptions. FY2028 compounds from FY2027.
- The original workbook is strictly read-only. Keep EPS share inputs separate from point-in-time valuation shares; explicitly label the owner-requested FY2026 post-offering scenario convention. Preserve dated provenance and capital-structure limitations.
- Do not push or deploy before the owner's publishing approval. Keep CHECKPOINT.md current and commit local changes at session end.
- (Nov 21) Branch-and-PR workflow: never push straight to `main`. Put each change on a branch, run `npm run verify`, and open a pull request for Justin to review and merge (merging deploys the site). List any Supabase migration or `scenario-api` deploy as a rollout step in the PR; those still need Justin's go-ahead.

## November 16 browser feedback

- Use one FY2025/FY2026 baseline table with individually expandable historical quarters. Keep Q4 2026 editable and calculate the annual baseline from fixed Q1–Q3 actuals plus that estimate. Clearly label derived Q4 2025 actuals.
- Above the baseline, show six short numbered setup steps with section links and per-case review checkboxes: baseline, NeuroStar, Greenbrook, combined earnings, shares/EPS, valuation. These replace the former right-hand explanation rail. Keep all metric calculations expandable inline.
- Remove the large bottom Sources & notes section and its navigation link; keep compact provenance in calculation disclosures and local documentation.
- On mobile, explain how to swipe to Q4 and the annual total. (Nov 18: quarter toggles are +/− boxes on the FY2025 and Q4 2026E headers.) Preserve the owner’s saved cases when adding fields.

## November 16 P&L and share-count feedback

- Use darker shaded column headers and baseline groups in this order: Greenbrook, NeuroStar, Consolidated. Use reported P&L/segment-note terminology, including Unallocated G&A, with plain-language explanations.
- Main headings are exactly: 1. 2026 Baseline; 2. NeuroStar Expenses & Results; 3. Greenbrook Expenses & Results; 4. Consolidated Expenses & Results; 5. Earnings per share; 6. Valuation. Remove section eyebrows and subtitles except a short Q4-baseline instruction and forecast-multiple valuation instruction.
- FY2026 defaults use editable post-offering basic/fully diluted counts excluding the underwriter option. Explain point-in-time scenario EPS versus annual weighted-average reported EPS. Preserve other saved inputs, future-year shares and separate dated valuation capital.

## Cloud hosting decisions

- User approved Vercel Hobby + Supabase Free, a separate personal Supabase organization (never IPN by default), and justin.cornetta@gmail.com as the application owner. No paid upgrades or domain purchases authorized.
- Accounts are invite-only. Each person's scenarios are private; sharing publishes only an explicit read-only snapshot through an unguessable, revocable link. Owner-created invitation links are copied and sent manually; the app does not send messages.
- Preserve original browser scenarios and verify the complete JSON cloud import before claiming migration success. Never overwrite cloud data from a stale device or silently replace existing cases. Surface save failures/conflicts and retain export/recovery paths.
- Cloud rollout is not complete until real authentication, cross-user isolation, save/readback, sharing/revocation and migrated-data comparisons pass. Local fixture QA is not live backend verification.

## November 17 password and storage preference

- User confirmed an 8-character password minimum with no required character classes. Keep frontend and Supabase Auth policy aligned.
- Earlier preference was accounts/cloud by default; superseded by the testing decision below. Account isolation does not prevent the project administrator from accessing cloud-stored scenario data.

## November 17 browser-only testing decision

- User asked to remove authentication while testing and revisit accounts later. Public builds open directly with browser-local saving and JSON Export/Import. Cloud mode requires explicit VITE_ENABLE_CLOUD=true.
- Keep private Supabase workspaces, Auth and RLS intact. Do not expose or embed the owner's saved cases in a public build. Preserve existing cases with private backups and normal Import. Cloud saving and snapshot sharing are parked.

## November 17 saving clarity

- Make saving obvious: a prominent Download backup button and Restore backup beside the automatic-save status. Explain same-browser/device return visits and downloading before clearing site data. Download all cases in one dated JSON file; preserve existing cases on restore. Keep the Personal Brand v0.3 styling and existing automatic saving.

## November 17 cost-method controls

- Starting point and each segment forecast must allow Cost of revenues or Gross margin, defaulting Greenbrook to costs and NeuroStar to margin. Keep FY2027 and FY2028 independent. Forecast cost inputs support direct dollars or existing annual growth.
- Switching methods preserves current results. Add gross profit/margin to the baseline with expandable numeric explanations. Q4 margin applies only to Q4; full-year margins use annual totals. Preserve old cases/backups and the read-only workbook.

## November 18 setup steps

- Remove the per-step “Reviewed” checkboxes and the “x of 6 reviewed” counter. Keep the six numbered steps as section links. Keep the stored `setup` flags in the model so older cases and backups still import unchanged.

## November 18 baseline cost toggle

- In the 2026 Baseline, remove the per-segment cost-method dropdowns and their explanatory note above the table. Use a compact $ / % toggle on each segment's Cost of revenues row instead ($ = enter Q4 cost of revenues, % = enter Q4 gross margin on the Gross margin row). FY2027/FY2028 forecast cost controls are unchanged.

## November 18 year-column expand

- Quarter expand/collapse is a +/− box on the FY2025 and Q4 2026E column headers (superseded the year-group row and the earlier buttons above the table).

## November 18 baseline YoY and segment profit

- Show YoY change under every Q4 2026E value (vs derived Q4 2025) and FY2026E total (vs FY2025). Gross margin shows percentage-point change, labeled "pp"; sign flips or a zero base show N/M. Keep the note neutral in color (cost increases are not "good").
- Each editable Q4 2026E input has its own $m / % YoY toggle beside the box (replaced the single column-header toggle, Nov 18). % YoY grows from Q4 2025 and the toggle only appears where Q4 2025 was positive; stored values remain dollars. Each row's choice is a per-browser preference, not saved with the case.
- Each segment in the baseline ends with a read-only, expandable Segment profit (loss) row (gross profit − SG&A − R&D, before unallocated G&A).

- (Nov 18) Baseline Q4 input boxes are compact (120px, right-aligned) rather than filling the column.

## November 18 readable calculations

- Calculation disclosures use the same rounding as the table (money 2 decimals, % 1, EPS 3, price 2, shares 2), not 6-decimal precision. Simple add/subtract calculations render as stacked lines (− / = column, labels, right-aligned amounts, bold total); multiplication/division formulas and bracketed amounts stay as short sentences; brackets inside labels such as "income (loss)" still stack (Nov 18). Avoid "× 100" style notation.

## November 18 metric help and sidebar

- Every metric label (baseline and forecast/earnings tables) has an ⓘ help popover on hover, focus or click: what it is, what it includes, and the filing source. Text lives in `src/metricHelp.js`, written in plain language and grounded in the 2025 10-K segment and tax notes and the September 2026 10-Q (business overview, notes 20–21). Keep definitions company-specific; do not invent composition the filings don't state.
- The Reconciliation adjustment is explained as a spare model line (normally zero because segment costs plus Unallocated G&A already equal reported operating expenses).
- Removed the sidebar “Your model / Change the inputs. Follow the results.” note.
- (Nov 18, later) Removed the grey helper lines under metric names in the forecast, consolidated and assumption tables; their content now lives in the ⓘ popover (input-specific guidance appears as an “In this model:” line). The ⓘ sits immediately after the metric name; the hover-only “Explain” link stays at the right edge of the label cell.
- (Nov 18, later) Reported baseline cells also show YoY: Q1–Q3 2026 vs the same 2025 quarter, FY2025 vs FY2024 (segment rows and Unallocated G&A, from `seed.prior`). Greenbrook FY2025 shows N/M because it was owned only from December 9, 2024. 2025 quarters show no YoY (no 2024 quarters stored).
- (Nov 18) Reconciliation adjustment removed from view: hidden in the baseline, earnings table, operating-expense formula and profit bridge unless a case has a non-zero value. It stays in the model so saved cases and backups calculate unchanged.
- (Nov 18) The baseline Consolidated group starts with read-only combined Total revenues, Cost of revenues, Gross profit and Gross margin (NeuroStar + Greenbrook), with YoY and expandable calculations. FY2025 YoY is N/M because FY2024 includes only about three weeks of Greenbrook.
- (Nov 18) After Unallocated G&A, the baseline Consolidated group shows read-only Total operating expenses (both segments' SG&A and R&D plus Unallocated G&A), Income (loss) from operations and Operating margin (operating income ÷ revenues, YoY in pp), before the non-operating lines.

## November 18 baseline notes and quarter expanders

- The 2026 Baseline has a Notes column on the right: one optional free-text box per metric for rationale (guidance, management commentary, benchmarks). Notes save with each case (`notes` object, keys `baseline-<path>`), travel in backups and copy with duplicates; they never affect results or comparison.
- New cases, and existing cases with no non-blank notes, are pre-filled from `src/seedNotes.js`: FY2026 guidance and Q3 2026 call commentary (Nov 4, 2026) taken from the Notion Research Log and STIM Model Research pages. Implied Q4 figures are guidance less reported Q1–Q3. Keep seeded notes sourced and dated; label inferences.
- The baseline header is a single row. Excel-style +/− outline boxes sit beside FY2025 (expands Q1–Q4 2025) and Q4 2026E (expands Q1–Q3 2026); the separate year row was removed.

## November 18 forecast tables match the baseline

- NeuroStar and Greenbrook each use one table (Revenues, Cost of revenues, Gross profit, Gross margin, SG&A, R&D, Total operating expenses, Segment profit) for FY2025, FY2026E, FY2027E, FY2028E plus Notes, replacing the separate assumptions and results tables and the “How to estimate costs” dropdowns.
- Cost method: a $ / % toggle on the Cost of revenues label sets costs vs gross margin for FY2027 and FY2028 together (supersedes the per-year method dropdowns; the model still stores each year). In cost mode each year has its own $m / % YoY toggle (cost basis).
- Revenue, SG&A, R&D and Unallocated G&A forecast inputs each have a $m / % YoY toggle (per-browser preference; stored driver stays the growth %). Every forecast, consolidated and EPS value shows YoY (pp for margins); FY2025 vs FY2024 where comparable, N/M where Greenbrook timing distorts it.
- Consolidated earnings and EPS tables have a Notes column (`notes` keys `forecast-<scope>-<metric>`). Unallocated G&A growth moved into the earnings table. The separate tax-method table was removed (Nov 18); a $ / % toggle on the Income tax row label switches FY2026–FY2028 between dollar taxes and a rate on positive pretax profit. Inputs are compact (120px, right-aligned) with the $m / % YoY toggle beside the input, as in the baseline. Every year table uses the baseline's 235px label column, and label toggles (e.g. Cost of revenues $ / %) sit right after the ⓘ.
- (Nov 18) Notes show as a compact note icon per row (filled when a note exists, hover shows a preview). Clicking opens a dialog to read or edit; Save note / Cancel, Esc cancels, Cmd/Ctrl+Enter saves. Read-only views show the note without editing.
- (Nov 18) FY2026 is set only in the 2026 Baseline. In the Consolidated table FY2026E values are read-only, explained as Q1–Q3 actual + Q4 estimate; only FY2027–FY2028 are editable there. The tax $ / % toggle covers FY2027–FY2028. FY2026 share counts stay editable in the EPS section (not in the baseline).
- (Nov 18) Removed the FY2026 post-offering note box under the EPS table at Justin's request. The share-count derivation and point-in-time caveat remain in the FY2026 basic/diluted calculation disclosure and ⓘ help.

## November 18 valuation redesign

- Section 6 has three parts: Today’s Valuation (renamed from Market today, Nov 18) (share price entered manually with its close date, basic / fully diluted toggle, market cap = price × shares, then + debt + minority interest − cash = EV); two side-by-side cards, Forward multiple · value today (FY2026E–FY2028E) and Future target · discounted to today (FY2027E–FY2028E, required return, valuation date, target-date cash and debt); and an Implied price by framework grid (EV / revenue, EV / operating profit, market cap / net income, P/E on EPS × FY2026E–FY2028E at per-row multiples).
- Metrics: revenue, operating profit, net income, EPS. Revenue and operating profit default to EV; net income and EPS to market cap; the card warns on a mismatched pairing. Each card shows every step and today's implied multiple. A radio picks which card feeds the summary bar.
- Capital defaults are a pro forma post-offering estimate (cash $33.7M, debt $50.0M, 96.48M basic / 103.48M fully diluted, underwriters' option not exercised), assuming the $15M Perceptive prepayment by Nov 30, 2026. Saved cases still on the untouched Sep 30 snapshot are upgraded; edited capital is kept. Automatic share-price lookup is deferred; default price is the Nov 10, 2026 close ($2.01) only when a case had none.
- (Nov 18) The Consolidated earnings table shows a read-only Operating margin row (operating income ÷ total revenues, YoY in pp) right after Income (loss) from operations, above Interest expense. Year tables with inputs keep FY2025/FY2026 columns at 118px and scroll horizontally below about 1,000px so toggles never overlap inputs.
- (Nov 18) Frozen headers: each table's header row (first cell names the section, e.g. "2. NeuroStar · $m") sticks under the summary bar while scrolling, and the baseline's Greenbrook / NeuroStar / Consolidated group rows stick beneath it while their group is on screen. Tables only freeze when they fit the page width; wider tables (expanded quarters, narrow windows) keep horizontal scrolling instead. `useStickyTableHeaders` measures the summary bar and toggles `.table-scroll.fits`.
- (Nov 18) Sections 2–5 tables fit from ~890px (reference columns 100px, inputs 104px, notes 52px) so their headers freeze in the in-app browser pane and typical laptop widths, not just the baseline.

## November 18 Phase 1: Peers and valuation methods

- Valuation uses one card with a three-way toggle — Forward multiple | Discounted target | Sum of the parts — replacing the two side-by-side cards; the selected method feeds the summary bar. Sum of the parts values NeuroStar and Greenbrook each on revenue or segment profit × its own multiple, subtracts unallocated G&A × a multiple (never omit it), then − debt − minority interest + cash ÷ shares.
- Section 7 Peers shows BrainsWay (NeuroStar analog) and LifeStance (Greenbrook analog) next to Neuronetics consensus and the current case: analyst consensus (revenue, adj. EBITDA, EPS; FY2025A–FY2028E) and today's price, market cap, EV, EV/revenue, EV/EBITDA and P/E. Clicking a multiple sends it to the Forward multiple card. Seed data lives in `src/peers.json` (Yahoo Finance consensus read Nov 18, 2026; company filings for cash, debt, shares; LFST FY2026 EBITDA = guidance midpoint); FY2028 left blank where no free figure exists. Edits are per browser (localStorage) and travel in backups; Reset restores the seed.
- Agreed plan: Phase 2 username + password (8+ chars, no email) with a one-time recovery code, invite-only sign-up; Phase 3 community table (published scenarios grouped by person, community median on top, owner's cases not pinned), read-only View with optional notes, Save + Publish bar with visibility / alias / notes settings, live published models with "last updated", free scenario names plus optional Base/Bull/Bear tag, keep autosave. No copy-to-workspace, no SOTP in Peers.
- (Nov 18) Info popovers are short: a one-line answer (`what`), an optional mini calculation table (`calc`), then 1–3 short bullets (`points`; long `includes` text is auto-split into bullets), and a one-line source. Keep new help text in this format.
- (Nov 18) Peers order: "How the market values them today" sits above "Analyst consensus". The consensus table pairs each peer with its Neuronetics analog — BrainsWay, NeuroStar (this case's segment), LifeStance, Greenbrook (this case's segment) — then Neuronetics consensus and the case total.
- (Nov 18) Peer multiples are hover-only `MathValue`s (no links, no dialog, no "use in Valuation"): hover/focus shows the math (price × shares → market cap → + debt − cash → EV ÷ metric, or price ÷ EPS) with dated sources. Reuse `MathValue` for other numbers that need a source and calculation.
- (Nov 18) Both peer tables run BrainsWay, NeuroStar, LifeStance, Greenbrook, Neuronetics (STIM), Neuronetics total. Every row carries an "Analyst consensus" (grey) or "Your model" (accent, tinted rows) badge. In the market table, NeuroStar and Greenbrook have no price or market cap; their EV is the Sum of the parts value from section 6, so their EV / revenue shows the multiple the user's own model implies. Removed the duplicate note under the market table.
- (Nov 18) The market table is grouped into TMS devices (BrainsWay, NeuroStar), Clinics (LifeStance, Greenbrook) and Consolidated (Neuronetics STIM, Neuronetics total), with a Source column ("Analyst consensus" / "Your model", model in accent text) instead of pills. The consensus table shows the same source as plain text in each group header.
- (Nov 18) Peer profit metric is GAAP operating income (EV / op. income FY2026E–FY2027E), not adjusted EBITDA. Peer operating income is an estimate from reported results (FY2026E = Q1–Q3 + Q4 at the Q3 run rate; FY2027E = FY2026E margin × consensus revenue), labelled "Estimated from reported results". NeuroStar and Greenbrook operating income = segment profit − unallocated G&A × revenue share, so segments compare with peers' after-corporate-cost operating income.

## November 18 EBITDA

- EBITDA everywhere is plain EBITDA = GAAP income (loss) from operations + depreciation & amortization (D&A); stock comp and one-offs stay as costs. Never mix in company "adjusted EBITDA" without labelling it.
- Neuronetics D&A is a consolidated input: FY2025 and Q1–Q3 2026 actuals from the cash-flow statements (quarterly 2025: 0.911/0.901/0.886/0.767; 2026: 0.745/0.729/0.742 $m); Q4 2026 is set in the baseline; FY2027–FY2028 in the Consolidated table. Baseline and Consolidated show D&A, EBITDA and EBITDA margin with explanations; NeuroStar/Greenbrook show no EBITDA (D&A isn't reported by segment).
- EBITDA is a Valuation metric (EV-based) and a grid row. Peers show EV / EBITDA using the same plain definition (BrainsWay includes depreciation of leased systems; it reports under IFRS). The market table has a FY2026E / FY2027E switch so it stays narrow. (Nov 22: the ⓘ on "How the market values them today" was removed at Justin's request.)
- (Nov 18) Every table sits in `TableScroll`. Tables that fit freeze their header against the page (under the summary bar). Tables wider than the screen (e.g. expanded quarters) become their own scroll pane capped to the screen height, with the header, first column and baseline group rows frozen inside it and always-visible scrollbars (replaced the earlier sticky proxy scrollbar).
- (Nov 18) Calculation explanations (baseline and forecast tables) stick to the left of the visible area, so they stay readable when a wide table is scrolled sideways.

## November 18 Phase 2: username accounts

- Sign-in is username + password (8+ characters, no email) with a one-time recovery code shown after joining, after every reset, and on request. Invite-only: the owner creates single-use 7-day invite links in an Invites panel and sends them personally. Visitors without an account see only sign-in (no try-it mode).
- Read-only share links are removed now; Phase 3 publishing replaces them (Justin chose "replace them now").
- On first sign-in, offer to move this browser's cases into the account (backup of the account's cases downloads first; browser copy untouched). Justin's stale Nov 17 cloud Base case is replaced this way.
- Live rollout (migration, function deploy, owner claim link, VITE_ENABLE_CLOUD=true) needs Justin's go-ahead; runbook in CLOUD-SETUP.md.

## November 18 email sign-in (supersedes username sign-in and recovery codes)

- Sign-in is email + password (8+ characters). Usernames stay as public display names (chosen at join, shown instead of the email; emails are visible only to the person and the owner). One-time recovery codes are removed.
- Joining still needs a single-use invite link; the person enters email, username and password. No confirmation email: the invite proves the invitation, so accounts are created with the email confirmed.
- Forgot your password sends a Supabase Auth reset email through Resend (custom SMTP) from a subdomain of Justin's existing justincornetta.com. The link opens a "Choose a new password" screen, then the workspace. Replies never reveal whether an email has an account.
- Justin creates the Resend account and pastes the API key into Supabase SMTP settings himself (credentials are never entered by an agent).

## November 21 Phase 3: community publishing

- Two workspace tabs in the account bar: My scenarios and Community. The publish status sits under the save status ("Only you can see this case. Publish to Community" / "Published to Community…" / "Hidden from Community…").
- Publish dialog: Show in Community (once published), Show my name as (username or a different name, 2–40 characters, never another member's username), optional Base / Bull / Bear label, optional note for viewers (1,000 characters). Publishing uses the saved copy on the server, so it waits for autosave.
- Published cases are live: Community reads each case from its owner's saved workspace (a deleted case can never stay visible). Each save updates a content hash and the "updated" time, guarded by workspace revision; deleting a case removes its publication row. Row notes are published with the case (the dialog says so).
- Community table: community median row on top, then groups by shown name (an opaque key per person + name, so an alias is not linked to a username), most recently updated first; nobody is pinned. Year switch FY2026E–FY2028E; columns Revenue, Operating income, EPS, Implied price (each case's own valuation settings; discounted-target cases show N/M for FY2026E like the summary bar), Updated, View.
- View opens the full calculator read-only with a banner (Back to Community, name, label, author, updated, note). Download/Restore backup are hidden there; no copy-to-workspace.

## November 21–22 UX pass, sharing and live market data (PR 1)

- Inter is the only font. Title in the top bar; case name edited in place with a switcher; icon buttons (new, duplicate, sharing, delete with confirm + undo) with hover labels; Account and Invites are pages; Community targets button in the side menu (members must share at least one model to open it; the server enforces this).
- Eight steps plus Additional instructions (links point at the control they mean). One-to-two sentence descriptions under each section. Side menu (numbered to match the sections): 1. 2026 baseline, 2. NeuroStar, 3. Greenbrook, 4. Consolidated, 5. Share count, 6. Price target, 7. Peer comparisons, 8. Share. Removed: Compare, footer, sharing labels, backup buttons when signed in.
- Sharing is section 8: Private or Share with Community, then Hide my name / Hide my notes / Hide my numbers (target price only), enforced server-side.
- Share price defaults to the previous STIM close (Yahoo, via scenario-api, cached 3 h); typing a price keeps it with a Use previous close link. Today's Valuation shares are section 5's FY2026E counts (edited from either place).
- Peers: analyst consensus updates daily from Yahoo through scenario-api (`analysts`, cached 20 h, falls back to the last copy): revenue and EPS averages (the consensus table has a Source column with the analyst count per line, e.g. "2–3 analysts' estimates", and EBITDA sits above Operating income), peers' prices, a Price target column (consensus mean only; "yours" = the case's implied price; its Source column just says "Analyst estimates") and clickable analyst rows that open a headed table (Firm, Rating, Last action, Date, Previous target, Price target). Editing peer figures keeps the edits until "Use latest consensus". "Your model" rows are not colour-coded. Market cap / EV of $1bn+ show as $x.xxbn.
- Community targets: Revenue, EBITDA, Operating income, Net income (common), EPS (2 decimals), Implied price; Updated shows MM/DD/YY over HH:MM.
- (Nov 22) No estimates of ours in the analyst rows: peers' operating income and EBITDA show reported FY2025 only (Source: "Reported only; no analyst forecast"); forecast years stay blank, and so do the peers' EV / op. income and EV / EBITDA multiples (Justin: leave blank rather than insert a number). User-edited peer figures still show.
- (Nov 22) The market table opens on FY2026E (every multiple filled); FY2027E is one click away.
- (Nov 22) No separate case row: the summary bar's left cell stacks the editable case name with its switcher above the year picker, with the case action icons (19px, so the bar keeps its height) in a vertical column to their right (hover labels open to the right). The "$ in millions, except per share" line was removed.

## November 25 open sign-up and account page

- Sign-up is open (Justin, Nov 25): the sign-in card has "Don't have an account? Create one", which opens Create your account (email, username, password) and signs the person in straight away. No confirmation email (Justin's choice). `scenario-api` `signup` creates the account and caps new accounts at 30 an hour. Old `?join=` links open the same form. Invite links and the Invite people button are gone.
- Sign-up asks only for email and password (Justin, Nov 26): no confirm-password field and no intro text on Create your account. A new member has no username. The Share panel's "Show my name as" is one free-text field (Justin, Nov 26), prefilled with the username or the case's current name; anything other than the username is saved as that case's alias. Members without a username must type a name or hide their name; `scenario-api` `publish` enforces this. Sign-in card copy: "NEURONETICS (STIM) FINANCIAL MODEL" / "Build your own model" / "Make your own forecast and see the models other members have shared."
- Removed (Justin, Nov 26): the "This browser has N cases saved without an account" banner that offered to move pre-account browser cases into an account. Since accounts went live the app never writes that browser copy, so only pre-Nov 18 browser users could ever see it. Any such data stays in that browser's localStorage (`neuronetics-scenarios-v1`) and can be recovered by hand.
- The owner keeps a Members page (Account → Manage members) to remove or restore access.
- The Account page is one centered column (520px): name and email, Change password (with the forgot-password hint under it), then Sign out.

## November 30 FY2026 guidance barometer

- Section 1 shows a compact “FY2026 vs company guidance” strip above the baseline table. It scores the case’s calculated FY2026 revenue, gross margin and operating expenses against the Nov 4, 2026 Q3 release and call ranges already in `src/seedNotes.js`: revenue $160–164m, gross margin 49–50%, operating expenses $92.5–95.5m. Below / within / above uses the same rounding as the tables. The track’s darker span is the range; the dot is the case. Color stays neutral (a position is not good or bad).
- The company also said operating expenses of $89–92m excluding stock compensation. The model keeps stock compensation in costs, so that figure is mentioned and not scored. No numeric FY2026 guide for operating income, EPS, EBITDA or cash. The strip does not change calculations, saved cases, backups or comparison, and it shows in read-only community view with no edit controls.

## November 30 "new model shared" emails

- Justin (Nov 30): when a member shares a new model with the community, every other member gets a simple email saying a new model was added, linking straight to that model. Link is `/?model=<publication id>`: after sign-in it opens that model read-only (or Community with "That model isn't shared anymore").
- The email also shows the case label and the member's note for viewers (both already shown in Community). Sent by `scenario-api` `publish` through the Resend batch API from `Neuronetics Scenarios <no-reply@mail.justincornetta.com>`, one email per recipient. Only the first time a case is shown in Community (recorded in `model_announcements`, so Private then Share again never re-sends; cases shared before Nov 30 count as announced). At most 3 announcements per member a day. A hidden name shows as "A member"; no numbers are in the email.
- Members can turn the emails off on the Account page ("Emails" section, on by default). The email footer links to `/?account=emails`.

## December 30 PDF download

- Download PDF saves the open case as a PDF (Justin asked for "a PDF of your model"). The button sits under Community targets in the side menu; on phones it sits beside the case name. It is not offered on other members' read-only models.
- The PDF holds the case's own figures: summary and guidance, sections 1–6 and the notes. Inputs are gold. Peers (analyst data) and sharing settings are left out. Only the selected valuation method is worked through; the implied-price grid is always shown.
- Figures come from the same helpers as the page (`src/present.js`), are assembled in `src/report.js` and drawn in `src/modelPdf.js`. Add a new model line to both the page and `report.js`. jsPDF loads only on the first click. It needs TTF fonts, so `public/fonts/Inter-*.ttf` are the site's woff2 files converted, with tabular digits.
