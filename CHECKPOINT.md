# Neuronetics scenario calculator checkpoint

## Status

The November 16 browser-feedback revision is implemented and locally verified. One FY2025/FY2026 baseline now has expandable historical quarters and editable Q4 2026. A six-step clickable, per-case review checklist replaces the explanation rail; the large Sources & notes section is removed. Inline calculations remain expandable. The original saved case is preserved exactly, including $60m FY2026 NeuroStar sales. Preview: http://127.0.0.1:4178/.

Private repository: https://github.com/justincornetta/neuronetics-scenario-calculator. Publishing to this private repo was explicitly approved in this chat. The verified revision is committed and pushed to `main`; no web deployment or PR was requested.

## Latest revision — November 16, 2026, evening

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
- Forecast average shares are editable workbook assumptions, not verified future issued shares. EPS is simplified; valuation dilution is an award sum without exercise proceeds. NCI book equity is a proxy, not a market valuation.
- Annual effective-rate taxes may differ from quarterly workbook taxes. No automatic loss tax benefit. No cash-flow/financing/covenant forecast.
- Scenarios persist only within one browser/origin; use JSON backups to move or protect them. Maximum 50 cases.
- QA used the available in-app browser, not multiple browser engines or assistive-technology certification. Source AI boards have different aspect ratios and no authoritative CSS dimensions; design comparisons are structural/content-region comparisons, not pixel-perfect claims.
- Tin Can relay recovered for the final milestone handoff. Cornbot confirmed routing a concise status update to Noah (Notion Organizer); no direct Notion writes were made.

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
