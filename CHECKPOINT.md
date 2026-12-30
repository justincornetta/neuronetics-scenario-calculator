# Neuronetics scenario calculator checkpoint

## Status

Current state (November 18, 2026):
- **Phase 2 sign-in is live** at https://neuronetics-scenario-calculator.vercel.app. Accounts are invite-only (owner's single-use 7-day links). Sign-in is email + password; usernames are public display names. Visitors without an account see only sign-in.
- **Password reset is by email** (Supabase Auth reset link → "Choose a new password"). One-time recovery codes were tried and retired the same day.
- **Reset emails** go through Resend from `Neuronetics Scenarios <no-reply@mail.justincornetta.com>` (domain verified; DNS on Vercel). Delivery to an outside address confirmed Nov 18.
- **Phase 3 community publishing + UX pass is live** (PR 1 merged Nov 22, 2026, merge `d946b2a`; production deployment `dpl_6WTYCQPvQzaV91MPoLSfkMBL5zWf` READY at https://neuronetics-scenario-calculator.vercel.app). Its backend (Nov 26: `scenario-api` v10 makes sign-up email + password only, no username; `publish` requires a typed name or Hide my name for members without a username. Nov 25: v9 adds open sign-up, the `signup` action, capped at 30 new accounts an hour; the app side is on branch `claude/ux-tweaks-nov25`): `scenario_publications` plus the Nov 21 hide options (migration `20261121180000_share_hide_options.sql`) and `scenario-api` v8 (v8 adds the `analysts` action: Yahoo analyst consensus for STIM, BWAY and LFST, cached in `app_settings.analyst_consensus` for 20 hours, falling back to the cache or seeded figures; v7: Community requires at least one shared case; v6 added the `quote` action: previous STIM close from Yahoo's free daily chart, cached in `app_settings.previous_close` for 3 hours).
- **Workflow (Nov 21):** every change goes through a branch and pull request; nothing is pushed straight to `main`. UX edits are made against a local copy on the live account (`npx vite --mode cloud --port 4179`, gitignored `.env.cloud.local`) and pushed to the PR in one batch.
- **Next:** Justin reviews the PR preview (try sharing with each hide option), then merge to `main`.

## Last session — December 30, 2026, second address

- The model is prepared to also show at `justincornetta.com/neuronetics-model`; the `vercel.app` address keeps working. justincornetta.com is the separate `personal-website` repo, which forwards `/neuronetics-model` and everything under it here.
- On Vercel, the build loads scripts, styles and fonts from `/neuronetics-model/` (`base` in `vite.config.mjs`), and `vercel.json` maps that back to the real files. Local and Sites builds still use `/`. Load public files through `import.meta.env.BASE_URL`, not `/fonts/...`.
- Password resets return to the address they were requested from (`resetReturnUrl`). Supabase Auth's redirect list must include `https://justincornetta.com/neuronetics-model`; without it, reset links open the `vercel.app` address.
- Browsers keep sign-ins per address, so people sign in once at each. New-model emails still link to the `vercel.app` address (`SITE_URL` in `src/notify.js`).

## Last session — December 30, 2026, PDF download

- Added Download PDF for the open case (see AGENTS.md, December 30). New dependency: `jspdf`. No Supabase migration and no scenario-api deploy.
- Opened as a pull request for Justin. Not deployed.

## Last session — November 30, 2026, FY2026 guidance barometer

- Section 1 now shows FY2026 revenue, gross margin and operating expenses against the Nov 4, 2026 company ranges ($160–164m, 49–50%, $92.5–95.5m). The comparison is display-only: it does not change calculations, saved cases or backups. No Supabase migration and no scenario-api deploy. Ex-stock-comp opex ($89–92m) is explained and not scored.
- Opened as a pull request for Justin. Not deployed.

## Last session — November 30, 2026, "new model shared" emails (PR, not live)

- When a member first shows a case in Community, `scenario-api` `publish` emails every other active member (with the emails on) through Resend's batch API: "{name} shared a new model with the community: “{case}”" and a View the model button linking to `/?model=<publication id>`. `model_announcements` makes it once per case ever; 3 a day per member; runs after the reply via `EdgeRuntime.waitUntil`; never fails the publish. Helpers in `src/notify.js`.
- Site: `?model=` opens that model read-only after sign-in (or Community with a "not shared anymore" note); Account page has an Emails section with an on/off checkbox (`emailSettings` action); `?account=emails` opens it.
- Verify: 62 tests (4 new notify tests; security test covers `model_announcements` and `notify_new_models`), lint, build, Deno check, migration applied over main's schema in PGlite. Fixture QA (`/fixture/outbox`): share sends to the two other members, signed-out link → sign in → model opens, opting out removes a member from the next send, stale link note, phone width 390px.
- Rollout steps are in CLOUD-SETUP.md; needs Justin's Resend API key as a Supabase secret.

## Last session — November 21, 2026 (evening), UX pass and sharing choices

- UX pass from Justin's review, all on PR 1: Inter font throughout; title in the top bar; case name editable in place with a switcher; icon buttons (new, duplicate, sharing, delete with confirm + undo); Account and Invites as pages; Community targets button replaces the My scenarios / Community switch; eight steps with Additional instructions (links point at the control); one-to-two sentence description under each section; side menu renamed to match and now tracks scrolling correctly. Removed: Compare, backup buttons and save row when signed in, footer, section 9, labels.
- Sharing (section 8) is on the page: Private or Share with Community, then Hide my name / Hide my notes / Hide my numbers (target price only). Enforced server-side in `sharedView`; anonymous cases get their own grouping key. 50 tests.
- Live: migration `share_hide_options` applied (3 boolean columns, default false; 0 publications existed), `scenario-api` v5 deployed (esbuild bundle); `publications` and `community` verified 200 from the signed-in local copy.
- Fix along the way: the Compare-style cleanup had dropped the 235px label-column rule; restored.

## Last session — November 21, 2026, README fix, PR workflow, Phase 3 built

- README rewritten for live accounts (it still described browser-only saving and share links). AGENTS.md records the branch-and-PR workflow.
- Phase 3: `scenario_publications` table (service-only, migration `20261121120000_community_publishing.sql`), `scenario-api` actions `publications`, `publish`, `unpublish`, `community`, and live refresh on `save`. Shared rules in `src/community.js`; UI in `src/Community.jsx` and `CloudApp.jsx`; App gained `initialActive`, `onActiveCaseChange`, `publishControl`, `readOnlyLabel`.
- Verify: 47 tests (new community tests; security test covers the new table), lint, build, 4 Sites tests, Deno check, esbuild bundle. Fixture QA (`node scripts/qa-cloud.mjs` now seeds two members with published cases): publish, taken alias refused, label/note, community grouping and median, year switch, read-only view (no editable inputs, no backup buttons), live refresh after an edit, hide, unpublish, deleting a case unpublishes, phone width 390px with no sideways page scroll. Screenshots in project files `phase3-community/`.

## Last session — November 18, 2026, switch to email + password sign-in (LIVE, including Resend reset emails — see CLOUD-SETUP.md)

- Starting state: username sign-in was live (VITE_ENABLE_CLOUD=true since Nov 18). Justin had claimed his owner account as `justin_cornetta` with a hidden username email; the rollout restored his Gmail as the sign-in email.
- Justin found the recovery-code step too much for members and chose email + password, with reset emails sent through Resend from his own domain (justincornetta.com, on Vercel DNS), usernames kept as display names, and invite links still required to join.
- Built locally: email sign-in, join form (email + username + password, no code screen), Forgot your password → Supabase reset email → "Choose a new password" screen (expired-link message too), Account panel shows username and email, owner members list shows emails. Recovery codes removed (UI, function actions, `account_recovery` table via migration `20261118160000_email_sign_in.sql`). Fixture `scripts/qa-cloud.mjs` fakes reset emails (`/fixture/reset-link?email=`).
- Verify: 42 tests (new email-rule tests; security test checks members see only their own email), lint, build, Deno check, all three migrations applied in order in PGlite (owner row kept). Fixture browser QA: invalid email, taken username, join straight into workspace, account panel, reset request, reset link → new password (mismatch caught) → workspace, old password refused/new accepted, expired-link message.
- Rolled out live the same evening (migration, function v3, owner Gmail restored, site pushed, live E2E passed, throwaway removed). Remaining: Justin sets up Resend on mail.justincornetta.com and pastes the API key into Supabase SMTP; until then only Supabase team addresses (Justin) receive reset emails.

## Last session — November 18, 2026, Phase 2 username accounts (backend live; site flag pending — see CLOUD-SETUP.md rollout status)

- Built username + password sign-in, invite-only joining with single-use 7-day links, one-time recovery codes with lockout, Account panel (change password, new code, sign out), owner Invites panel, and the move-browser-cases prompt. Share links and bootstrap removed. New `src/accounts.js`, migration `20261118120000_username_accounts.sql`, rewritten `scenario-api` and `src/CloudApp.jsx`, stateful fixture `scripts/qa-cloud.mjs`.
- Verify: 42 tests (new accounts tests; security test covers recovery/invite tables), build, 4 Sites tests, Deno type check, migration applied over the Nov 17 schema in PGlite. Browser QA on the fixture: join (invalid/reserved username messages), recovery code screen, move cases + reload persistence, change password (wrong/right current), forgot password (wrong code, loose-typed right code, new code issued), owner invites/members. Default build has no sign-in code.
- Not live: Supabase migration, function deploy, owner claim link and VITE_ENABLE_CLOUD=true await Justin's go-ahead (runbook in CLOUD-SETUP.md).

## Last session — November 18, 2026, published Phase 1 and UI refinements

- With Justin's approval, pushed the 42 local commits (through `698a70b`) to GitHub main. Vercel production deployment `dpl_GpQwjaE7TzmYxhTu16trKEF2iTbW` is READY and aliased to https://neuronetics-scenario-calculator.vercel.app.
- Before pushing: verify (lint, 38 tests, build) and all four Sites tests pass. Live check: all seven sections render (including Peers and EBITDA), no load-error notice, no console errors. Browser-only mode is unchanged; cloud stays off.
- Next: Phase 2 sign-in (username + password, recovery code, invite-only), then Phase 3 community publishing.

## Last session — November 18, 2026, EBITDA added

- Model: new consolidated D&A input (seed, quarterly, nine-month, prior and forecast values from Neuronetics cash-flow statements) and EBITDA / EBITDA margin; upgradeDa migration; grid merges new metrics; validation requires D&A ≥ 0. EBITDA added as a Valuation metric. Baseline and Consolidated tables show D&A (editable Q4 / FY2027–28), EBITDA and EBITDA margin with formula text and help.
- Peers: plain EBITDA = operating income + D&A for BrainsWay (incl. leased-system depreciation) and LifeStance, FY2026E from Q1–Q3 + Q4 run rate, FY2027E at the FY2026E margin; older saved peer data (which held company adjusted EBITDA) is replaced with plain EBITDA. Market table now has a FY2026E/FY2027E switch with EV/revenue, EV/op. income, EV/EBITDA and P/E, plus a definitions popover.
- 38 tests pass (new EBITDA/migration test). Browser checked baseline, consolidated, valuation metric list and peers. Before re-enabling cloud, the scenario-api validator must also accept `da`. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, Phase 1: peers and valuation toggle

- Added section 7 Peers (BWAY, LFST, STIM consensus, current case) with consensus table, market multiples and click-to-use multiples; seed data in src/peers.json from Yahoo Finance consensus (read Nov 18, 2026) and company filings; editable per browser and included in backup export/import. BWAY 1:1 ADS ratio since Mar 3, 2026 noted.
- Valuation now has a single card with a Forward / Discounted / Sum of the parts toggle; new valueSotp model function, sotp seed/migration/validation, Compare and summary bar support. 37 tests pass. Browser: peer multiples (BWAY 4.3× FY26 EV/revenue, LFST 3.1×, STIM 1.0×), SOTP steps reconcile; owner's Forward setting restored; console clean.
- Next: Phase 2 sign-in (username + password + recovery code, invite-only), then Phase 3 community and publishing. Pushing the local commits before Phase 2 is recommended (awaiting Justin's go-ahead).

## Last session — November 18, 2026, frozen headers for sections 2–5

- Sections 2–5 tables were 1,000px minimum in a ~970px pane, so they side-scrolled and could not freeze. Narrowed reference columns (100px), inputs (104px) and notes (52px); minimum is now 890px. Verified at the pane's width: NeuroStar, Greenbrook, Consolidated and EPS headers all pin at the summary bar; no toggle/input overlap. `npm run verify` passes. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, frozen table headers

- Added sticky table headers under the summary bar and sticky baseline group rows; header first cells now name the section (1. 2026 Baseline · $m … 5. EPS). Sticky only applies when a table fits its container (overflow-x containers block page-relative sticky); wider tables keep side scrolling. Uses setTimeout (rAF pauses in hidden panes). Verified at a 1400px viewport: NeuroStar header and baseline NeuroStar group row freeze correctly. `npm run verify` passes. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, operating margin row

- Added consolidated opMargin to the model and a read-only Operating margin row above Interest expense (FY2025 −21.1% in the owner's case through FY2028E 7.9%). Fixed toggle/input overlap at narrow widths (fixed table layout ignored min-width): reference columns now 118px and year tables with notes have a 1,000px minimum width. `npm run verify` passes; browser checked. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, valuation redesign

- Rebuilt section 6: Market today (manual price/date, share-basis toggle, market cap → EV bridge with editable debt, NCI, cash), forward-multiple and discounted-target cards with step tables, today's implied multiple, mismatch warnings and a summary-bar selector, plus an implied-price grid by framework and year. Model: VALUATION_METRICS, marketToday, valuePick, impliedMultiple, valueCase(c, settings, year), upgradeValuation migration and validation; seed capital is the pro forma post-offering estimate (cash $33.7M = $22.1M + $27.7M net proceeds − $16.1M Perceptive prepayment and fees; debt $50.0M). Compare and summary bar use the new logic.
- Found and fixed during QA: saved cases with a blank share price failed validation after the new default; blank price is now allowed and old cases get the Nov 10 close. Owner's case loads with its 40× operating-profit choice and 12% discount preserved.
- `npm run verify` passes (36 tests, new revenue/EV and migration tests). Browser checked all three parts; console clean after reload. Old valuation CSS classes are now unused (harmless). Automatic price lookup and a cash-flow forecast are open follow-ups. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, EPS note removed

- Removed the post-offering share note box below the EPS table; derivation remains in the FY2026 share calculation disclosure and help text. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, FY2026 set only in baseline

- Consolidated FY2026E interest, debt loss, other income, tax and NCI are now read-only (previously a second way to edit the baseline's full-year values); their disclosure reads Q1–Q3 actual + Q4 estimate. Tax $ / % toggle now covers FY2027–FY2028 only. FY2026 shares remain editable in EPS. Local case shows FY2026 debt loss $2.04m = $0.54m Q1–Q3 + $1.50m Q4 entered. `npm run verify` passes; browser checked. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, tax method folded into tax row

- Removed the Tax method table; the Income tax row now has a $ / % label toggle (FY2026–FY2028 together) and shows rate inputs with the resulting dollars in % mode. With about $454M of federal NOLs, dollar tax near zero remains the sensible default even if the company turns profitable. `npm run verify` passes; local browser toggled % and back with results restored. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, segment footnote removed

- Removed the footnote under the NeuroStar/Greenbrook tables (cost-toggle explanation and Greenbrook FY2025 N/M note) at Justin's request; the ⓘ help covers the cost toggle. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, table widths aligned

- All year tables now use the baseline's 235px label column, toggles beside inputs (not stacked) and label toggles right after the ⓘ; Notes header shortened to “Notes”. `npm run verify` passes; local browser checked NeuroStar and Consolidated, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, note icons

- Replaced inline note text boxes with a note icon per row that opens a dialog (portal, focus-trapped; Save/Cancel; Esc cancels; Cmd/Ctrl+Enter saves). Filled icon marks rows with notes; Notes column narrowed to 64px. `npm run verify` passes; local browser opened the NeuroStar revenue note and closed it unchanged. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, forecast tables in baseline format

- Rebuilt NeuroStar/Greenbrook sections as single tables with inline inputs, $m / % YoY toggles, a label $ / % cost-method toggle (FY2027–FY2028 together), YoY under every value and a Notes column. Consolidated and EPS tables gained YoY, Notes and compact inputs; Unallocated G&A growth moved into the earnings table with a $m / % YoY toggle. Removed the per-year cost-method dropdown component and its CSS (a first CSS clean-up attempt broke braces; stylesheet rebuilt from HEAD plus this turn's additions).
- `npm run verify` passes (34 tests). Local browser: toggling NeuroStar revenue to $m and costs to $ and back left results unchanged (EPS $0.032); consolidated and Greenbrook tables render; console clean. Valuation and capital tables unchanged apart from compact inputs. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, baseline notes and +/− expanders

- Added a Notes column to the baseline (auto-growing text box per metric; saved in the case's new `notes` field, validated as id → string ≤2000 chars; included in backups; ignored by Compare). Old backups gain the field on import.
- Pre-filled notes (`src/seedNotes.js`) for new cases and cases with only blank notes: FY2026 guidance (revenue $160–164M, GM 49–50%, opex $92.5–95.5M with implied Q4 ranges), Q3 2026 call commentary on Greenbrook revenue/margin/SG&A, NeuroStar units, G&A one-offs, Perceptive prepayment, ERC, NOLs. Sources: Notion Research Log (Q3 2026 results) and STIM Model Research (Greenbrook revenue page).
- Replaced “Show quarters” with Excel-style +/− boxes on the FY2025 and Q4 2026E headers and removed the year-group header row (single header row).
- Before re-enabling cloud: the scenario-api validator must accept the `notes` field (in addition to the earlier expanded-model change).
- `npm run verify` passes (34 tests, including notes backup round-trip and migration). Local browser: notes pre-filled and editable, +/− works, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, operating lines in baseline

- Added read-only Total operating expenses, Income (loss) from operations and Operating margin to the baseline Consolidated group (after Unallocated G&A), computed for every period from segment data plus Unallocated G&A; values match the earnings table (FY2025 opex $103.74m / op −$31.44m). Added Operating margin help text. `npm run verify` passes; local browser checked, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, combined baseline rows

- Added read-only combined Total revenues, Cost of revenues, Gross profit and Gross margin at the top of the baseline Consolidated group, computed from both segments for every period, with YoY (FY2025 N/M due to the Greenbrook acquisition timing) and stacked calculation disclosures. `npm run verify` passes; local browser checked Q4 revenue disclosure, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, adjustment line hidden

- At Justin's request, hid the Reconciliation adjustment (always zero) from the baseline, earnings table, opex formula text and profit bridge; it reappears only for a case with a non-zero value, and the model still includes it. `npm run verify` passes; local browser shows no adjustment row and a clean console. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, historical YoY

- Baseline reported cells now show YoY (Q1–Q3 2026 vs same 2025 quarter; FY2025 vs FY2024 for segment rows and Unallocated G&A; Greenbrook FY2025 N/M due to the Dec 9, 2024 acquisition). Subtotal-row label cells now have an opaque background so sticky labels don't show scrolled numbers through them. `npm run verify` passes; local browser checked (e.g. NeuroStar FY2025 revenue −11.7%). Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, helper text folded into ⓘ

- Removed helper text under metric labels (MetricRow, segment drivers/cost rows, consolidated assumptions); descriptions now appear in the ⓘ popover, with “In this model:” guidance for inputs. ⓘ placed directly after the label; Explain affordance moved to its own right-aligned (non-tabbable, aria-hidden) button. `npm run verify` passes; local browser checked consolidated section and popover; console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, metric help popovers

- Added ⓘ help popovers to every metric label in the baseline and forecast/earnings tables (`src/metricHelp.js`, sourced to the 2025 10-K and Sept 2026 10-Q). Popovers render in a portal so sticky table columns don't cover them; they close on scroll, blur, mouse-out or Escape. Removed the sidebar “Your model” note. A CSS clean-up briefly broke the dev stylesheet; restored from HEAD and reapplied only the intended changes.
- `npm run verify` passes (33 tests). Local browser: baseline Reconciliation adjustment and earnings-table NCI popovers display fully; console clean after reload. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, per-row entry toggles

- Replaced the single $m / % YoY toggle in the Q4 column header with a toggle beside each eligible Q4 input (positive Q4 2025 base). Choices persist per row in this browser only. `npm run verify` passes; local browser confirmed independent row states and a clean console. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, readable calculations

- Calculation disclosures (baseline, forecast, comparison, valuation) now use display rounding instead of 6 decimals; simple +/− calculations render as stacked lines with a bold total; wording simplified (no "× 100"). One test updated to expect the rounded 103.48m share text; model values unchanged.
- `npm run verify` passes (33 tests). Local browser: baseline segment profit and consolidated 2027 gross profit disclosures checked, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, baseline YoY, % entry and segment profit

- Baseline now shows YoY change under each Q4 2026E value (vs Q4 2025) and FY2026E total (vs FY2025); margin in pp, sign flips/zero base N/M. Q4 header toggles entry between $m and % YoY (positive Q4 2025 bases only; values still stored as dollars; per-browser preference). Added a read-only Segment profit (loss) row per business.
- `npm run verify` passes (33 tests). Local browser: YoY math spot-checked (GB Q4 revenue +13.7%, FY +16.5%), 20% growth entry produced $28.18m and was restored, segment profit GB Q4 $2.95m reconciles, console clean. Committed locally; since pushed and deployed (see above). Follow-up: Q4 input boxes narrowed to 120px, right-aligned.

## Last session — November 18, 2026, year-header quarter expand

- At Justin's request, removed the 2025/2026 “Show quarters” buttons above the baseline table; the 2025 and 2026 column-group headers now expand/collapse their quarters. Also reformatted App.jsx with Prettier after the earlier Nov 18 edits.
- `npm run verify` passes (33 tests). Local browser: both headers expand and collapse, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, inline baseline cost toggle

- At Justin's request, replaced the two Q4 2026 cost-method dropdowns and their note above the baseline table with a $ / % toggle on each segment's Cost of revenues row. Switching converts from the current result, so earnings are unchanged; % is disabled when Q4 revenue is zero but costs are positive. Forecast-year controls unchanged.
- `npm run verify` passes (33 tests). Local browser: toggled Greenbrook to % and back with summary results unchanged, margin row becomes editable, mobile 375px fits, console clean. Committed locally; since pushed and deployed (see above).

## Last session — November 18, 2026, setup checkboxes removed

- At Justin's request, removed the “Reviewed” checkboxes, the “x of 6 reviewed” counter and the edit-clears-check logic from the six setup steps. Steps remain numbered section links. The model still stores `setup` flags so old cases/backups migrate unchanged.
- `npm run verify` passes (lint, 33 tests, build). Local preview at 127.0.0.1:4178 shows the steps without checkboxes and a clean console. Committed locally; since pushed and deployed (see above).

## Last session — November 17, 2026, selectable cost assumptions

- Added independent cost-of-revenues/gross-margin methods for each segment in Q4 2026 and FY2027/FY2028. Defaults remain NeuroStar margin and Greenbrook costs. Forecast cost mode accepts dollars or annual growth. Switching converts from the current result; baseline gross profit/margin and numeric calculation disclosures are now visible.
- Old browser cases/backups migrate without replacing original inputs or identity. Fresh private owner export is qa-artifacts/pre-cost-methods.json; its full calculated results exactly match the prior model. Workbook and parked Supabase workspace are untouched. Before reenabling cloud, redeploy scenario-api with the expanded model validator; see CLOUD-SETUP.md.
- npm ci, lint, 33 tests, production build and four Sites checks pass. Local browser edit/reload, method conversion, formulas, quarterly history expansion and console checks pass. One read-only design reviewer returned GO after a forecast-column mobile overlap fix; rechecked 390/1280/1440px and all sections. Evidence in design-qa.md.
- Published feature commit 7f233dc; Vercel deployment dpl_A7nxry4ksM1qF3BpZZVLH6c58aRU is READY. Live defaults and exact gross-profit disclosure verified; console is clean. Fresh qa-artifacts/post-cost-methods.json validates and preserves every original field/identity and full calculated results compared with the prior model and pre-update export. Proof: qa-artifacts/cost-methods-live.jpg. Owner's Base case remains selected in production IAB tab 8. Follow-up documentation commit changes no app code.
- Tin Can relay remains unavailable; concise milestone sync is pending and does not block this update.

## Last session — November 17, 2026, clearer saving controls

- Replaced small Export/Import actions with prominent Download backup and Restore backup controls below the summary results. Added same-browser/device return instructions and backup guidance, a dated filename and a download-started message explaining restoration. Existing autosave, storage key and model data are unchanged. Kit: Personal Brand v0.3.
- npm ci, lint, 27 tests, production build and all four Sites checks pass. Local browser QA covers desktop/mobile layout, a valid four-case download, successful restore without replacement, reload and empty console warnings/errors. Published 64b7c6d; Vercel deployment dpl_8TmgmQdVS4eqCiyCSL9LwXG2uNvC is READY. Live download works; before/after exported cases match exactly, including IDs and every input. Production console is clean. Screenshot: qa-artifacts/personal-brand-backup-controls.jpg. Existing Base case stays selected in IAB tab 8.
- Tin Can inbox failed at 17:20 EST; earlier doctor within the hour found the relay offline and no local fix. Milestone sync remains pending.

**Current override (November 17, browser-only testing):** User requested removing sign-in and revisiting accounts later. Frontend defaults to browser-local saving and Export/Import; VITE_ENABLE_CLOUD=false is set in production/preview. Password handoff is cancelled. Private cloud Base case remains at revision 1 with Auth/RLS unchanged. Earlier cloud rollout details below are historical, not an instruction to resume password setup.

Local verification passed: npm ci, verify (lint, 27 tests, production build), all four Sites tests; browser edit/reload persistence, duplicate/compare, direct entry from an expired invitation URL and no console warnings/errors. Default bundle excludes Supabase/auth strings. Fresh private backup: qa-artifacts/pre-local-mode-cloud-backup.json. Publication and owner browser restore are the remaining verification steps for this session. Tin Can doctor at 17:13 EST confirms correct local binary/MCP but unreachable relay, no proven replacement; milestone sync remains pending.

Published browser-only entrypoint in 3e7dba4 and tablet naming fix in 11c771f; deployment dpl_4XH2x7esocXrXzYDZcKfPG11aQko is READY. Production opens without sign-in. Original Base case restored in owner IAB tab 8, renamed back to Base case, and untouched fresh workbook seed removed through reversible UI control. Reload shows the one original case and expected results. Final exported document matches every original scenario field/name except the deliberately regenerated import ID. Cloud backup exactly matches migration source. Local Export/Import, naming, console and hosted bundle checks pass. Proof: qa-artifacts/browser-only-production.jpg; final private export: qa-artifacts/browser-only-production-export.json. Browser-only saving is per browser/origin: Chrome or another device requires Import of the private backup; never claim it automatically syncs. Original localhost data and Supabase revision 1 remain preserved.

The hosted calculator is deployed and the owner’s **one Base case is saved in Supabase and verified identical to the fresh browser export**. Production: https://neuronetics-scenario-calculator.vercel.app. Final user handoff: the owner invitation has been accepted in IAB tab 8, which is on “Choose your password.” Justin must enter/confirm a password and submit; do not enter it for him. All independent provisioning/security checks are complete.

Supabase: personal Free org `boltpnjnoespqrjlbhoz`, project `vnrsnssftgatproudqiv` (`neuronetics-scenarios`, us-east-1). **Every Supabase call must include personal `link_id: link_6afc5a09e3f881918e3922ee6c988ff9`.** Reconnection added a second account; omitting link_id initially used IPN or errored. IPN resources remain untouched.

Vercel project `prj_I9P2afqa3bUAFpNte5kPg4q8uy3V`, team `team_e2lB4bG76YNBeC7OeuhVZ9vU`. Configured production deployment `dpl_HTuZDhev2zDhuQwcgi5X2c4KfPP5` of `9f2ca669565032c10a04a0a3bfb034b7d8a15b57` is READY. Public URL/key are configured; no service key in frontend/Vercel. Later documentation pushes rebuild the same frontend automatically.

Original localhost at http://127.0.0.1:4178/ is unchanged. Current import source is gitignored `qa-artifacts/migration-source.json`; earlier backups also retained. Owner ID `c2d4b47d-8edd-4d71-b5aa-a915673865fc`, workspace revision 1. Workbook remains read-only. Publishing was approved; no PR.

## Last session — November 17, 2026, simpler passwords

- Justin confirmed lowering the password minimum to 8 characters and keeping accounts/cloud saving as the default after discussing administrator access and browser-only tradeoffs. No browser-only public mode added.
- Updated both password fields and plain-language instruction; no required digits, symbols or uppercase. Applied the approved Supabase password policy in the dashboard. Invitation fixture now supports the verify endpoint for local QA.
- `npm ci`, lint, all 27 tests and production build pass. Local browser QA verifies the displayed policy, both minimum-length attributes, absence of character-pattern requirements and empty console logs. No owner financial inputs changed. Screenshot: `qa-artifacts/password-eight-preview.jpg`.
- Published `6c9b59094fdec4cfd8dfe928e7e543da5a92eb8e`; deployment `dpl_4B6Q8bXKDwfxstff46PaU6njohy7` is READY. Verified the actual hosted setup displays eight characters, both fields enforce minLength=8 with no pattern, and console logs are empty. Screenshot: `qa-artifacts/password-eight-live.jpg`.
- Opened the signed-in owner workspace and observed original Base case with “Saved to your account” and unchanged summary results. Generated a fresh recovery link for Justin through the owner invitation UI, accepted it, and left updated password setup in IAB tab 8. Closed outdated tab 6. No password entered by the agent. Owner must finish that handoff; do not rerun bootstrap or overwrite scenarios.
- Tin Can doctor at 10:12 EST confirms correct local 0.15.0 binary/MCP but unreachable relay; no local fix. Do not repeat before 11:12.

## Last session — November 17, 2026, cloud provisioning

- Created the authorized personal Free project, inspected its empty schema, applied `invite_only_workspaces`, deployed `scenario-api` v1 with its own explicit session/membership checks. Public signup and anonymous signin disabled; email enabled, password minimum 12, OTP expiry 3600 seconds. Site URL and exact redirect URL point to production.
- Imported fresh browser export with one-time privileged bootstrap; database JSON equality is true for every case/input/ID. One active owner, zero active shares and zero bootstrap settings at final verification. No owner scenario was used to test sharing.
- Live API tests pass: bootstrap replay denial, invite-token authentication, signup rejection, missing/invalid session rejection, member isolation, owner-only invitations, RLS anonymous/cross-account/direct-write denial, save/readback, 409 stale-save rejection, immutable snapshot, cross-user revocation protection, owner revocation and inactive-member denial.
- Production browser QA with synthetic account passes: password signin, autosave acknowledgment, reload keeps Q4 input, share creation, unauthenticated readonly view with disabled inputs and expandable actual calculations, signout and revoked-link screen. Browser logs were empty. All QA links revoked, both synthetic accounts inactive and demoted to members; retired session denied (401 after signout).
- Health advisors clean; security has only informational RLS-without-policy on `app_settings` (intentional service-only table), performance only unused index on newly created shares table. Function logs in rollout window show log entries only, no warning/error entries.
- Owner invitation accepted successfully. Password-entry handoff displayed and requested via async user input. Proof: `qa-artifacts/owner-password-setup.jpg`. Await completion before claiming the owner has signed in with their new password.
- Tin Can inbox remains unreachable; previous doctor within the hour already found no local fix. Milestone summary remains pending and must not block deployment.

## Last session — November 17, 2026, hosting retry

- Verified the user-supplied personal organization URL in the signed-in dashboard. Connector access is still scoped elsewhere; no repeated project-creation attempt against IPN.
- Created the authorized Vercel Git-linked project; remote build passed and production alias resolves. Hosted setup page has no console warnings/errors. Evidence: `qa-artifacts/vercel-setup-2026-11-17.jpg`. Full live authentication/save/share tests remain pending Supabase provisioning.
- Generated `supabase/migrations/20261117133815_invite_only_workspaces.sql` with pinned CLI 3.2.0 after reading command help. Its contents match the already tested `supabase/schema.sql`; not applied to any hosted database.
- Preserved fresh exported scenario backup with exact JSON comparison. The original local browser remains unchanged.
- Tin Can doctor at 08:36 EST: local config/binary/MCP valid (0.15.0), relay unreachable and no proven replacement. No local fix identified; milestone sync still pending. Do not repeat doctor before 09:36.

## Last session — November 16, 2026, cloud rollout

- Discovered Vercel `justin-cornetta` team `team_e2lB4bG76YNBeC7OeuhVZ9vU` on Hobby. Supabase connector exposes only IPN org `swietwmvfctmfjhxxqih`; user explicitly requested creating a separate personal Free organization. Dashboard sign-in handoff is open in Chrome tab 1280944872 at https://supabase.com/dashboard/sign-in?returnTo=%2Forganizations. User was asked to sign in and reply; still pending at last check.
- Added cloud account shell, sign-in and invitation acceptance/password flow, owner membership controls, serial autosave with optimistic revision conflict handling and account-scoped local recovery, readonly snapshot viewer and revocation. Auth server configuration and live tests remain pending. Backend uses service credentials only inside Supabase Edge Function; all data tables have RLS and narrow grants.
- Current implementation/rollout instructions: CLOUD-SETUP.md. No secrets or scenario backups committed. Only user-authorized server-side bootstrap will import existing cases after project provisioning.
- `npm ci`, dependency lock update, lint/build, 27 tests including actual Postgres/PGlite RLS and save-queue race tests, four Sites tests and Deno Edge Function type check pass. Local browser fixture checks cover sign-in, saved edit/reload, immutable share, disabled inputs with active formulas, revocation and sign-out. These do not substitute for live Supabase tests.
- Product design review found and fixed panel focus/scroll restoration and invitation-recipient binding. Browser verified focus returns to trigger and changing recipient clears old link. Final review result recorded in design-qa.md.
- Original scenario pre/post JSON matches exactly except export timestamps; one Base case with $60m FY2026 NeuroStar revenue and requested post-offering shares.
- Tin Can unavailable; doctor 19:37 EST confirms correct MCP/binary 0.15.0, configured relay unreachable and no discovered replacement. No local repair available. Do not repeat doctor before 20:37; pending milestone sync must not block local work.

## Last session — November 16, 2026, 18:48 EST

- Applied all eight new browser annotations: grouped baseline, darker table headers, P&L terminology, exact numbered headings, concise instructions and post-offering shares. Recorded durable preferences in AGENTS.md.
- Read the primary November prospectus and September 10-Q. Basic shares = 77.728311m + 18.750000m; fully diluted scenario sum adds 7.001m awards. Excluded the actual 15% underwriter option and ungranted reserves. UI/source disclosures clearly distinguish point-in-time scenario EPS from annual weighted-average reported EPS and explain loss-year antidilution.
- Seed defaults updated; active saved Base case updated through UI. Pre/post JSON exports prove every other saved value is unchanged. Existing backups are not automatically overwritten. Future-year shares and dated valuation capital remain separate.
- `npm ci`, `npm run verify` (lint, 23 model tests, production build) and `npm run test:sites` (4 tests) pass. No dataless files. Browser checks covered grouped Q4 input calculation in a disposable duplicate, quarter expansion, keyboard formula opening/closing, source disclosure, reload persistence, responsive table access and empty console/error logs. Removed QA duplicate; restored viewport.
- Read-only design reviewer returned GO after inspecting all six desktop sections and mobile baseline, segment, consolidated, shares and valuation. Evidence: design-qa.md and gitignored qa-artifacts/pnl-*.jpg.
- GitHub remains PRIVATE. This revision is committed and pushed under the existing explicit approval; final remote comparison verifies HEAD. Workbook unchanged; no PR or hosted deployment.
- Tin Can milestone handoff failed again at 18:47 EST: configured relay did not answer and discovered peers did not prove the relay key. No local repair available from the earlier doctor result. Concise Notion milestone sync remains pending; do not block local/GitHub completion.

## Previous revision — November 16, 2026, evening

- Read current project guidance, AOG, project brief, Personal brand and frontend review recipe. Worked in the clean local project checkout; no dataless files or workbook writes.
- Added historical quarterly flows using the existing research data and primary filing checks. Derived Q4 2025 from full year minus Q1–Q3; unit tests reconcile all baseline rows. Source details remain inline and in README.
- Added backward-compatible checklist migration. Original saved inputs and valuation settings compare exactly between pre/post UI exports. Tested edits only in a duplicate and removed that duplicate afterward.
- `npm ci`, lint, 21 model tests, production build and four Sites tests pass. Browser checks include quarter expansion, edits, check persistence, case comparison, tax modes, keyboard formula disclosures, all six links, and desktop/mobile layouts.
- One product-design reviewer returned GO after moving the quarter controls outside the mobile scroller and adding a visible swipe cue. Fixed stale section-navigation highlighting. Final evidence and limitations are in `design-qa.md`; screenshots are gitignored in `qa-artifacts/`.
- Tin Can inbox and doctor could not reach the configured relay. Tailscale is Running and the local node is Online; none of the discovered peers proved to be the relay. No local repair was available. Concise milestone sync to Cornbot remains pending; local work continues per the operating guide.

## Earlier implementation and publication — November 16, 2026

- Justin approved pushing the verified build. Confirmed repository visibility is private, checked clean Git status and absence of dataless files, and pushed local history to `origin/main` successfully. This follow-up changes documentation only; existing passing app verification remains applicable.

- Implemented the approved warm guided workspace in React/Vite, using local Personal brand fonts and Phosphor icons. Added per-result hover/focus affordances and click/keyboard disclosures with actual calculation values.
- Read the investment workbook without changing it. Captured relevant annual rows in `workbook-reference.json` and seeded FY2026/2027/2028 to reproduce its annual totals. Verified FY2025 and nine-month segment/capital definitions against primary filings.
- FY2025 annual reference: $149.157m revenue; −$31.436m operating income; −$38.998m common earnings; weighted-average shares 65.951m. Correct cash reference is $28.134m.
- Default 2026/2027/2028 operating income: −$8.9646447m / $0.511m / $14.18070879m. FY2028 common earnings $4.407595662m and diluted EPS approximately $0.04305999608. No hidden rounding plug is needed; explicit adjustment defaults to zero.
- Implemented annual/Q4 baseline helper, taxes in annual dollars or rate on positive annual pretax income, separate EPS and valuation shares, loss-year antidilution, dated cash/debt/NCI bridge, P/E and equity/earnings methods, optional discounting and dated quote.
- Added duplication/renaming, two-case comparison with FY2025 reference and exact profit bridge, browser-local persistence, validated JSON export/import, reversible case removal and fresh workbook case creation.
- Fixed first-focus numeric entry behavior, simplified displayed input precision, and added comparison explanations/history after QA. Removed all QA case copies; base case remains.
- `npm ci`, lint, 18 model tests, production build and 4 Sites runtime/packaging tests pass. Local browser QA covers input edits, immutable history, formulas, keyboard interaction, comparison, tax/valuation modes, backups, persistence, undo and responsive layout. Final console query empty; no framework overlay.
- Design review passed: `design-qa.md`. Screenshots are local in `qa-artifacts/` (gitignored). `overview.jpg` is final handoff proof. Selected references live in `design/`.
- Preview server runs on localhost port 4178. In-app browser tab retained as deliverable. No workbook writes.

## Next steps

1. Watch the daily analyst update (`scenario-api` `analysts`, cached 20 h). If Yahoo starts refusing the server, the app falls back to the last good copy, then the seeded figures; Finnhub is the candidate backup (test script `scripts/finnhub-test.mjs`; the key Justin saved in `.env.finnhub.local` was rejected as invalid on Nov 22, so it needs a fresh copy from the Finnhub dashboard).
2. Possible follow-up: split each company's firm table into firms counted in the consensus target and older ratings, and label the market-table count as price targets (proposed Nov 22, not yet decided).

## Open decisions

- Round EPS to two decimals everywhere, or only in Community targets?
- Exempt the owner from the Community share gate?
- Delete the two inactive Nov 17 test accounts?

No paid upgrades or custom domain authorized.

## Known issues and limits

- Valuation capital is a pro forma post-offering estimate (labelled in the app). The share price defaults to the previous STIM close from Yahoo.
- FY2026 EPS uses explicitly labeled point-in-time post-offering scenario shares at the owner’s request; it is not a GAAP annual weighted-average EPS forecast. FY2027/FY2028 average shares remain editable workbook assumptions. Fully diluted counts are an award sum without exercise proceeds. NCI book equity is a proxy, not a market valuation.
- Annual effective-rate taxes may differ from quarterly workbook taxes. No automatic loss tax benefit. No cash-flow/financing/covenant forecast.
- Cases save to each member's account (Supabase Free; subject to inactivity pauses). Maximum 50 cases.
- Peer operating income and EBITDA show reported FY2025 only: there is no free analyst forecast, and Justin chose blanks over our own estimates.
- QA used the available in-app browser, not multiple browser engines or assistive-technology certification. Source AI boards have different aspect ratios and no authoritative CSS dimensions; design comparisons are structural/content-region comparisons, not pixel-perfect claims.
- An earlier milestone reached Cornbot/Organizer, but the current relay is unavailable again. The latest P&L/share-count milestone sync is pending; no direct Notion writes were made.

## References

- Handoff: ../../Notes/neuronetics-scenario-app-handoff.md
- Workbook (read-only): https://docs.google.com/spreadsheets/d/1eojnp4tJJRJo9Hvh3snCKWAtFF5Cun1V5YVZAn4gvnM/edit?gid=601
- Model conventions and primary filing links: README.md
- Project Notion home: https://app.notion.com/p/3b42386c248f8122a3ace730791f1987
- STIM research: https://app.notion.com/p/41a2386c248f81598186e3b6c9d0d681
- Personal Brand v0.3: https://app.notion.com/p/3f82386c248f816d9fb1c2974d336c1a

## Linked PRs and commits

No PR. The following commits are on remote `main`. Prior planning commits: `1d5a67d` approved scope; `f847e1d` expanded design previews. Implementation commit: `c0f8639` — `feat: build guided Neuronetics scenario calculator with historical references`.

Publishing follow-up: initial pushed head `9a6970e`; this checkpoint update records the completed upload. A final remote-head comparison verifies the follow-up documentation commit as well. Tin Can inbox was unreachable on the publishing turn; pending concise publication-status sync must not block the completed GitHub action.


Latest revision commit: `feat: simplify baseline with quarterly actuals and guided setup`. Final remote verification checks that local `HEAD` and remote `main` match. The original case’s pre/post backups are local QA artifacts and are excluded from Git.

Current revision commit message: `feat: organize P&L sections and seed post-offering shares`. Previous remote head: `37a8b77`. Final remote verification checks the new local HEAD against origin/main.

Cloud implementation commit message: `feat: add invite-only cloud workspaces and snapshot sharing`. Rollout is blocked on personal-org connector access, not complete.

Hosting retry commit: `chore: prepare database migration and record hosting setup`. Git-linked Vercel builds automatically on main; until env configuration is complete it remains the setup page.

Cloud completion documentation commit: `docs: record hosted deployment and verified scenario migration`.
