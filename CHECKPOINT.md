# Neuronetics scenario calculator checkpoint

## Status

The latest November 16 P&L/browser-feedback revision is implemented and verified. The baseline has darker column headers and Greenbrook, NeuroStar, Consolidated row groups. All six headings match Justin’s requested wording, with short instructions only for baseline and valuation. Reported P&L/segment labels replace simplified metric names; plain-language definitions and expandable formulas remain. FY2026 basic/diluted inputs now use 96.478311m/103.479311m post-offering scenario shares, excluding the underwriter option. Original saved case changes are limited to those two authorized inputs; FY2026 NeuroStar revenue remains $60m. Preview: http://127.0.0.1:4178/.

Private repository: https://github.com/justincornetta/neuronetics-scenario-calculator. Publishing to this private repo was explicitly approved in this chat. The verified revision is committed and pushed to `main`; no web deployment or PR was requested.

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

1. Justin reviews the local calculator and supplies any desired refinements.
2. If Justin requests a hosted version, deploy the verified app to the selected service. If opening a future PR, follow the pr-documentation skill and include screenshots plus an approved deploy preview.
3. Update dated capital inputs from confirmed closing/debt/share information before treating the valuation bridge as current. Do not silently alter the original workbook or its reverted offering assumptions.

## Open decisions

No design/model decisions block this version. The private GitHub push is approved and complete. A web deployment has not been requested. No need to re-ask the approved defaults or permission for this push.

## Known issues and limits

- Valuation capital snapshot predates the November offering. Reviewed 8-K describes expected closing; actual closing/option exercise/debt repayment was not confirmed. App labels this and all future capital entries explicitly. No live quote feed.
- FY2026 EPS uses explicitly labeled point-in-time post-offering scenario shares at the owner’s request; it is not a GAAP annual weighted-average EPS forecast. FY2027/FY2028 average shares remain editable workbook assumptions. Fully diluted counts are an award sum without exercise proceeds. NCI book equity is a proxy, not a market valuation.
- Annual effective-rate taxes may differ from quarterly workbook taxes. No automatic loss tax benefit. No cash-flow/financing/covenant forecast.
- Scenarios persist only within one browser/origin; use JSON backups to move or protect them. Maximum 50 cases.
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
