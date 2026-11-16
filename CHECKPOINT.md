# Neuronetics scenario calculator

## Status
Design selection pending. No application code or deployment yet. Private GitHub repository created at https://github.com/justincornetta/neuronetics-scenario-calculator and cloned locally. Initial planning commit remains local until implementation passes QA and publishing is approved.

## Last session — November 16, 2026
Justin approved all recommended modeling and product defaults and requested a beginner-friendly plain-language calculator and a new GitHub repository. Generated three design concepts using Personal Brand v0.3. Product Design requires a visual selection before implementation. The existing workbook was read only and must remain untouched.

Later in the same session Justin requested full segment and consolidated breakouts for each option. Delivered six extended image mockups, two per original option, preserving the original 1/2/3 mapping. Each pair shows segment assumptions/results and consolidated earnings/shares/valuation. All use an illustrative shared example rather than verified company forecasts. No application code was created.

## Approved scope and decisions
- One workspace: editable FY2026E annual baseline; independently editable FY2027E and FY2028E assumptions. FY2028 growth compounds from the same case's FY2027 outputs.
- Start with reconciled, dated, editable workbook estimates. Optional reported nine months plus Q4 estimate helper.
- NeuroStar: annual revenue growth, standalone gross margin, direct SG&A growth, direct R&D growth.
- Greenbrook: annual revenue growth, cost-of-revenue growth, direct SG&A growth, direct R&D growth.
- Show each segment's revenue, cost of revenue, gross margin/profit, direct operating expenses, and operating profit before corporate G&A. Validate disclosures before using the label Segment GAAP operating income.
- Consolidated bridge: corporate G&A growth; annual interest, debt-extinguishment loss, other income, taxes and NCI income. Corporate expense included once; reconcile costs and any eliminations.
- Direct annual tax expense by default, optional rate calculator on positive annual pretax income; no automatic tax benefit in loss years.
- Separate annual weighted-average basic/diluted EPS shares and dated point-in-time basic/fully diluted valuation shares. Apply loss-year antidilution to reported-style EPS. Do not assume reverted November offering edits are current verified share data.
- EV/GAAP operating income, P/E, and market-cap/common-net-income valuation. Nonpositive earnings are not meaningful for conventional positive multiples.
- Undiscounted forward-multiple implied price default. Optional future target/present value mode with visible date and rate. Current valuation uses dated current capital structure, adjusted only for verified later events; future target uses separate target-date assumptions.
- Optional dated reference quote and upside/downside, no live quote dependency initially.
- Base case, cloning/renaming, two-case comparison, browser-local storage, export/import backup. Match valuation settings initially in comparisons. Explain what changed with a reconciling contribution bridge in disclosed calculation order.
- Plain language throughout: everyday label plus formal term, definitions near inputs, expandable formulas with actual numbers. Millions of dollars/shares; dollars per share. Clear signs and estimate/source/date labels.

## Design options (display order is authoritative)
1. Open ledger: /Users/jcornetta/.codex/generated_images/01a1e51a-100c-7c33-84d2-badf2c2fd06c/exec-c30b5702-8339-442a-b72b-032733129420.png
2. Guided workspace: /Users/jcornetta/.codex/generated_images/01a1e51a-100c-7c33-84d2-badf2c2fd06c/exec-453064f9-94f9-47e1-ab00-61917d7b7ed2.png
3. Two businesses, one result: /Users/jcornetta/.codex/generated_images/01a1e51a-100c-7c33-84d2-badf2c2fd06c/exec-15b98040-03c0-4d19-bb38-0bfdeca66aa3.png

Mockups are visual targets only, not verified financial calculations. Copy the selected target into project assets before referencing it from project files.

### Expanded previews (original option numbers unchanged)
All paths below are under `/Users/jcornetta/.codex/generated_images/01a1e51a-100c-7c33-84d2-badf2c2fd06c/`.

| Original option | Segment details | Consolidated earnings, EPS and valuation |
| --- | --- | --- |
| 1 | exec-184e9c7a-07e9-4e40-8179-e9cc8edcc33d.png | exec-1949f8a2-ada1-4953-87ba-80be2851697e.png |
| 2 | exec-49c6738a-ac3f-4123-ba60-a21aa6368924.png | exec-7db5b0e2-16f5-4a83-ace3-c030a226433c.png |
| 3 | exec-eb2fbe61-73ee-488b-ba96-776bc62fd524.png | exec-ec9a69ed-37f8-4274-930b-c325e827c388.png |

Implementation corrections: generated preview copy is not authoritative. Total potential diluted shares of 105m includes 100m basic plus 5m additional, not 105m additional. Calculated consolidated revenue/costs must not look editable. Growth input rounding must not cause displayed formulas to imply exact equality when approximate. Define debt-extinguishment loss broadly (accounting loss on retiring/replacing debt), not only an early-payment fee. All baseline input dollars must be editable even if a mockup depicts only revenue as an input. Verify arithmetic and every explanatory definition in implementation.

## Next steps
1. Receive visual selection; then read Product Design image-to-code skill and implement the chosen layout with all approved behaviors.
2. Read current workbook and primary disclosures, reconcile FY2026, cost basis/eliminations, shares and capital structure. Keep snapshot/source notes; no workbook edits.
3. Implement and meaningfully test financial calculations, edge cases, comparison attribution and persistence/import validation.
4. Install from lockfile; run lint/build and local browser QA for affected workflows, console/page errors and responsive layout.
5. Update this checkpoint and commit. Publish/push/open PR only after local QA and Justin's publishing approval. Follow pr-documentation skill for any PR.

## Open decisions
Visual choice only. Modeling defaults above are approved; do not re-ask them.

## Known issues
No app exists yet. Exact financial seeds, share counts, capital structure and segment reconciliation remain to be verified. Image-generated sample figures and phrasing are illustrative and may contain errors.

## References
- Handoff: ../../Notes/neuronetics-scenario-app-handoff.md
- Workbook (read-only): https://docs.google.com/spreadsheets/d/1eojnp4tJJRJo9Hvh3snCKWAtFF5Cun1V5YVZAn4gvnM/edit?gid=601
- Project Notion home: https://app.notion.com/p/3b42386c248f8122a3ace730791f1987
- STIM research: https://app.notion.com/p/41a2386c248f81598186e3b6c9d0d681
- Personal Brand v0.3: https://app.notion.com/p/3f82386c248f816d9fb1c2974d336c1a

## Linked PRs and commits
No PR or remote commits yet. Local planning commit: `docs: record approved calculator scope and design options`.
