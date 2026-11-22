# Design QA — quarterly baseline revision, November 16, 2026

Final result: **GO**, confirmed by the single read-only product-design reviewer after the mobile correction.

## Scope and visual direction

The owner’s three annotated browser comments are the visual source for this revision. The warm guided workspace remains, with one baseline table, an above-baseline six-step guide, and no right explanation rail or large bottom Sources & notes section. Numbered section headings now match the checklist. Metric calculations remain inline and expandable.

## Evidence and resolved finding

Screenshots are in gitignored `qa-artifacts/`. Desktop checks used measured CSS widths 1280 and 1440; mobile used 390. The browser retains its existing 90% zoom. Final full-section captures use screenshot clip coordinates scaled by the measured device pixel ratio (0.9); earlier uncorrected scrolled captures can contain blank trailing canvas and are not evidence of app whitespace.

- `revision-overview.jpg`: final guide and expanded 2026 baseline, original saved case.
- `revision-desktop-1280-top.jpg`, `revision-desktop-1280-baseline.jpg`, `revision-desktop-1280-segment.jpg`, `revision-desktop-1280-consolidated.jpg`: desktop top/middle calculations; captured before final toolbar refinement.
- `revision-mobile-baseline-final.jpg`: final mobile baseline with both year toggles above the table and visible swipe instruction.
- `revision-mobile-valuation-footer-final.jpg`: complete final mobile valuation section and footer.
- `revision-mobile-full.jpg`: supplementary complete mobile route; corrected focused captures are preferred for reading details.

The reviewer initially returned NO-GO because the 2026 toggle and Q4 edit column were offscreen on mobile with no immediate scroll cue. Moved both year toggles into a toolbar outside the horizontal scroller and added “Swipe across to edit Q4 and see the full-year total.” Rechecked toggles and keyboard access. Reviewer then returned GO after inspecting the corrected mobile baseline and valuation/footer. Also fixed stale navigation highlighting while the guide is visible. Desktop hierarchy, optical spacing, plain-language labels, input/actual distinction, and inline formula states passed. There is no role-conditional or authentication UI in this app.

## Functional verification

- Installed locked dependencies with `npm ci`; no dataless files. Lint, 21 financial/model tests, production build and four Sites runtime/packaging tests pass.
- Historical quarter tests reconcile all 15 baseline rows to FY2025 and reported nine-month 2026. Q4 2025 sales correctly derive to $18.291m NeuroStar and $23.486m Greenbrook.
- Exported the owner’s original case before revision. After QA, exported again and compared every original ID, name, financial input and valuation setting: exact equality after excluding the newly added review flags. Original NeuroStar FY2026 sales remain $60m. No workbook writes.
- In a disposable duplicate, edited Q4 NeuroStar sales to $20m and observed the $63.372m annual total. The corresponding review check cleared. Checked again, reloaded, reselected the duplicate, and verified persistence and original-case isolation.
- Comparison correctly attributes changed sales/profits and ignores review flags. Unit tests also verify old-backup migration, financial equality and strict flag validation.
- Tested tax rate with a profitable baseline, then entered Q4 tax dollars; the displayed calculated tax and switch back to dollar mode were correct.
- Tested each of the six setup links, both year toggles, read-only historical cells, Enter activation, inline segment and consolidated formulas, and close/reopen. Horizontal table scrolling keeps the metric labels visible. No page-wide horizontal overflow at the three tested widths.
- Removed only the temporary QA copy using the reversible UI action. The original case remains, all review checks initially unchecked.
- Final console query contained no warnings/errors and no framework overlay was present. Preview remains at http://127.0.0.1:4178/.

## Limits

Verification uses the available in-app browser, not multiple engines or a screen-reader certification. Historical Q4 2025 is derived, not directly copied as a quarter; this is labeled. Existing dated capital and simplified EPS limitations are unchanged and documented in README. Browser-local cases still need exports for backup.

---

## Earlier implementation review (historical)

# Design QA — November 16, 2026

final result: passed

## Visual truth and evidence

Selected option 2 references: `design/selected-segments.png` (1122 × 1402 pixels) and `design/selected-consolidated.png` (946 × 1663 pixels). These are generated design boards, without a browser CSS viewport or device density. The final implementation intentionally adds the subsequently requested FY2025 column and per-result disclosure, replaces illustrative values with sourced data, and uses more vertical space for plain-language descriptions.

Rendered local app: http://127.0.0.1:4178/. Screenshots in `qa-artifacts/`:

- `overview.jpg`: final starting screen, base case, disclosures closed, default explanation rail. 1279 × 1096 captured pixels; measured browser viewport 1167 × 986 CSS pixels.
- `segments-desktop.jpg`: NeuroStar gross-profit disclosure open, FY2028, with all four years visible. Captured 1367 × 1731 pixels after requesting 1122 × 1402 viewport; actual browser reported 1246 × 1557 CSS pixels because of its existing 90% zoom.
- `consolidated-desktop.jpg`: focused operating-profit formula, FY2025–FY2028 results and nonoperating bridge inputs. 1279 × 1096 pixels.
- `comparison-desktop.jpg`: two cases, historical reference, forecast differences and expanded operating-profit calculations.
- `mobile-overview.jpg`: 463 × 1042 pixels. Requested 390 × 844, measured 433 × 937 CSS pixels at existing zoom. The page width was 416 CSS pixels, below the viewport width; tables have deliberate horizontal scrolling inside their containers.
- `mobile-segments.jpg` and `mobile-shares.jpg`: supplementary detail states. Native browser captures of scrolled states contain trailing canvas; they are used only for the visible content regions, not to infer page whitespace.

The reference and rendered screenshots were opened together in the same comparison inputs: segment reference + open segment; consolidated reference + operating-profit detail; segment reference + final overview. Full-view comparisons evaluated the three-column composition, hierarchy, colors and typography. Focused visible table/disclosure regions evaluated labels, numeric alignment, input contrast, totals, formulas and year controls. Comparisons were proportional content-region comparisons, not pixel-diff comparisons: capture density, source-board aspect ratios, the added historical column and increased description spacing prevent a literal pixel overlay. No screenshot was stretched or presented as a same-size overlay.

## Findings and resolved issues

No actionable P0/P1/P2 visual findings remain.

- Resolved input defect: changing precision on focus could interfere with the first fill. Focus no longer rewrites the input. Retested entering 25% NeuroStar growth from an unfocused input; FY2028 sales became $76.88m and the original case stayed $68.99m.
- Resolved consistency gap: comparison originally lacked FY2025 and per-result disclosures. Both were added. The final comparison screenshot and DOM verification show historical operating loss of $31.436m and the actual A/B calculation, with a reconciled $6.070578m difference.
- Resolved readability issue: initial six-decimal inputs were too busy. Percentages display up to two decimals and dollar/share entries up to three; expanded formulas retain six decimals. Full precision remains stored unless edited.
- Resolved keyboard gap: the case-name dialog traps Tab/Shift+Tab and supports Escape. Result controls are native buttons with expanded state, and keyboard activation was tested.

These were functional/content refinements before the final visual pass, not claims of extra pixel-comparison iterations. The final pass found no further visual fixes necessary.

## Required fidelity surfaces

- **Fonts and typography:** locally bundled Inter 400/600/700 for headings, figures and body (Justin chose it on Nov 21, 2026 over the Personal brand's Bricolage/Hanken pair, for a more professional, easier-to-read financial model). Bold totals, quiet descriptions, tabular figures and readable wrapping preserve hierarchy. More text per result is intentional for the requested beginner-friendly explanations.
- **Spacing and layout:** narrow section navigation, central assumptions/results and sticky contextual rail preserve option 2. The FY2025 column takes additional width. Results occupy more height than the generated board because every metric has a short explanation and independent disclosure. At smaller widths the rail is hidden and the same explanation stays inline. No page-wide horizontal overflow was observed.
- **Colors/tokens:** warm paper #F6F4EF, near-white surfaces #FFFDF9, dark ink #1B1714, sand totals #E8DED1 and restrained ochre #8E6214. Editable fields, historical shading, totals and focus states are distinct. No gradients or decorative art added.
- **Image quality/assets:** the selected interface contains no required photographic or illustrative assets. No raster assets were substituted with drawn approximations. Icons are standard Phosphor components. Reference images are retained only as design evidence, not used as functional UI.
- **Copy/content:** sales, direct costs, company-wide costs and shareholder profit have short definitions. GAAP operating income, NCI and EPS are explained where needed. All calculations use actual case values. The mock's sample figures and design-preview headings were removed. Data dates, tax conventions and share-count limitations are visible.

## Browser workflow evidence

Using the Codex in-app browser, tested:

1. Mouse open/close, Enter activation and year switching for historical and forecast calculations.
2. Duplicate, rename, edit, original-case isolation, reload persistence and scenario switching.
3. Separate annual forecast drivers and FY2028 compounding; unchanged FY2025 historical values.
4. Q4 helper: $43.372m reported nine-month NeuroStar sales + $20m Q4 = $63.372m annual baseline. Invalid negative sales rejected while keeping last valid results.
5. Annual dollar taxes and 25% effective-rate mode, including displayed tax calculation.
6. All three valuation methods, discounted future target, dated optional quote and upside/downside.
7. Two-case comparison, matched settings, changed assumptions, earnings bridge and expanded earnings/share-price formulas.
8. Export downloaded JSON; import restored two cases without replacing originals. An invalid backup was rejected. Removed test cases and verified Undo restoration, then removed QA copies.
9. Summary switched to FY2025 and showed historical operating loss, common loss and EPS; forecast summary restored.
10. Desktop and narrow/mobile layouts, horizontal table access, mobile navigation and inline explanations. Final default viewport restored; only the base case remains.
11. Final browser log query returned no warnings or errors. No Vite error overlay present. Preview left open as a deliverable.

## Verification and residual limits

`npm ci`, `npm run verify` (lint, 18 financial tests, production build), and `npm run test:sites` (4 packaging/runtime tests) passed. Financial tests reconcile to source annual totals and cover taxes, dilution, zero denominators, valuation bridges, discount dates, case isolation, import validation and comparison attribution.

This is browser QA in the available in-app engine, not a cross-browser certification or screen-reader audit. Browser-local scenarios do not sync between devices. Dated capital assumptions precede the November offering; that financial data limitation is explicitly surfaced and is not a hidden design defect.

## Open questions

No implementation decision remains. The owner approved the private GitHub push on November 16, 2026, after this local QA passed. Web deployment has not been requested.

## Implementation checklist

- [x] Source references and rendered implementation inspected together.
- [x] Requested FY2025 references and per-result disclosure implemented.
- [x] Primary workflows and responsive states checked.
- [x] Financial verification and production packaging passed.
- [x] Local preview left running; workbook untouched.

## Follow-up polish

Optional later iteration: a more compact density mode for experienced users. It is not needed for the approved plain-language first version.


## November 16 P&L and post-offering revision — final review

Authority: Justin’s latest eight annotated browser comments override earlier mock copy and hierarchy. Main headings now match all six requested strings exactly; only baseline and valuation retain brief instructions. Baseline groups are Greenbrook, NeuroStar, Consolidated. Header shade #e4dacc is darker than body/total rows. Reported P&L labels and segment-note SG&A/Unallocated G&A retain plain-language definitions and inline calculation buttons.

Reviewed rendered desktop at 1440 × 1000 and 1280 × 960 CSS pixels and mobile at 390 × 844. Native browser section captures in `qa-artifacts/pnl-{baseline,ns,gb,combined,shares,valuation}-desktop.jpg`, `pnl-{baseline,ns,combined,shares,valuation}-mobile.jpg`, `pnl-overview-1280.jpg` and final `pnl-baseline-final.jpg` were inspected directly. Long labels wrap within the metric column. Mobile tables scroll within their containers; document width 373px was below the 390px viewport. A Q4 Unallocated G&A input was reachable at x222–373px. Quarter controls and swipe cue remain outside the scroller. Captures use native browser clips at existing 90% zoom, without image alteration; some section clips include adjacent boundaries.

Browser checks: changing Q4 Greenbrook revenue to $30m in a duplicate produced $104.611m annual revenue; duplicate removed afterward. Both years expanded to their correct quarterly headers. Keyboard Enter opened/closed the FY2026 diluted EPS explanation, showing −$19.766556m ÷ 96.478311m = −$0.204881. Post-offering source disclosure opens/closes and gives all arithmetic, excluded 15% option, excluded reserves, simple award-sum limitation and assumed closing. Reload preserved the authorized inputs. Final exported-case comparison differs only in FY2026 basic/diluted shares (and export timestamp); all other fields match the pre-edit backup. Final browser warnings/errors query empty, no framework overlay, viewport restored and preview retained.

Verification: npm ci, lint, 23 model tests, production build and four Sites tests passed. New model tests reconcile the prospectus share additions/exclusions and verify that changing FY2026 shares leaves operating results, future years and valuation inputs unchanged. No workbook writes.

One read-only product-design reviewer inspected all six desktop sections and five mobile sections, plus source/accessibility structure. Verdict **GO**: clear hierarchy, clean long-label wrapping, distinct totals, accessible quarter controls and explicit share-count conventions. No material design fixes remain. This is available-browser QA, not cross-engine or screen-reader certification.


## Invite-only cloud frontend — November 16, 2026

Reviewed account login, owner invitations, link management and read-only snapshots using the explicitly local fixture (`scripts/qa-cloud.mjs`). Evidence: `qa-artifacts/cloud-login.jpg`, `cloud-login-mobile.jpg`, `cloud-links-desktop.jpg`, `cloud-shared-desktop.jpg`, `cloud-invites-mobile.jpg`. Mobile measured 390 CSS px with no page-wide overflow; desktop captures use full-page native clips from scrollY=0 to avoid the browser's inactive-tab/zoom capture issue. No screenshot manipulation.

Local browser checks passed login, edit/autosave/reload, immutable snapshot after the source changes, disabled shared inputs with active keyboard calculation buttons, link revocation, sign-out and mobile layout. API fixture uses synthetic owner@example.test and is not evidence of real Supabase auth or cloud persistence. Actual RLS schema was separately tested in Postgres/PGlite for anonymous access denial, own-row-only reads, cross-account isolation, denied direct writes/role elevation, and disabled-member workspace denial.

The required read-only designer initially found two material issues: newly opened panels did not receive focus, and changing an invitation email could leave the previous recipient's link visible. Both were fixed. Keyboard opening now focuses and scrolls to the panel heading; closing restores trigger focus. Invitation requests bind the normalized recipient and disable edits while pending; links display the fixed recipient and clear when the email changes. Browser verified heading/trigger focus and zero remaining links after recipient change. Busy controls prevent overlapping panel actions; revoke clears the current link. Final reviewer verdict: **GO for the local frontend**, no material product-design issues. Live backend readiness is explicitly pending and outside this verdict.
# November 17 selectable cost assumptions — GO

One read-only product-design reviewer inspected the full public browser-only flow at 1440, 1280 and 390px: baseline, both businesses, consolidated earnings, shares, valuation and footer. Personal Brand v0.3 remains the visual authority; Justin's requested independent cost/margin choices define the content. Defaults, units, calculated versus editable values, and numeric disclosures are understandable. Optical spacing and purpose checks pass. An initial mobile forecast-selector overlap was fixed with scoped table column widths and rechecked at all three widths. No material blockers remain.

Keyboard focus is visible and Enter opens calculations. No console warnings/errors or page-level horizontal overflow observed. Local edits verify Q4 margin holding as revenue changes, fixed dollar costs, independent year/segment methods, exact formula values and reload persistence. Unit coverage verifies migrations, negative margins, zero revenues/prior costs, backup round trips and downstream earnings/valuation. Parked cloud/auth paths were not exercised in this review.

Native browser evidence (gitignored): qa-artifacts/review-cost-gb-mobile-fixed.jpg, review-cost-ns-mobile-fixed.jpg, review-cost-gb-1280-fixed.jpg, review-cost-ns-1440-fixed.jpg, review-cost-formula-1280.jpg, review-cost-consolidated-1280.jpg, review-cost-shares-1280.jpg, review-cost-bottom-1280.jpg, review-cost-footer-mobile.jpg and review-cost-top-purpose-1440.jpg. This is available-browser QA, not cross-engine or screen-reader certification.

Live verification: 7f233dc deployed READY. Production defaults match the requested methods; gross-profit disclosure shows exact dollar arithmetic. Fresh UI download compares identically for every original input, ID and calculated output against the pre-update export and prior model. No production scenario edits were needed. Console warnings/errors empty. Final screenshot: qa-artifacts/cost-methods-live.jpg.

