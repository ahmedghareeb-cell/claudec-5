# Handover: HR Toolkit required changes (9 Dec 2026 spec)

No AI service is used anywhere. `npm test` checks that no AI endpoint, key field or embedding code ships.

## Built and tested here
| Spec | What exists | How it was checked |
|---|---|---|
| UX-01 | New heading and description, hero reduced, primary actions Browse tools / Help me choose, Continue a draft only when a draft exists, "Built with Claude" moved to About | Browser, EN and AR |
| UX-02 | Fixed decision tree (`#choose`) mapping to tool IDs, Back and Start again | Browser |
| UX-03 | Cards with purpose, output, languages, export types; breadcrumbs; stable links `#tool-02-1`; old `#module-06/2` links redirect; favourites and recents store tool IDs only | Browser |
| UX-04 | Local index with EN/AR synonyms, Arabic normalisation, one-edit typo tolerance, result count, context line, reset, suggestions, keyboard Up/Down/Escape | `scripts/logic-test.mjs` and browser |
| WF-01 | Understand, Prepare, Fill, Preview, Review, Export on all 40 tools; editable preview labelled "Manually edited"; changed form values never silently overwrite edits | Browser, 480 step renders without errors |
| WF-02 | Build prompt, Copy prompt, View original prompt; safety lines added; clipboard failure shows a selectable text box; nothing is sent anywhere | Tests and browser |
| WF-03 | Weights total 100, rating range, voluntary leavers not above total, review dates in order, minimum group size 5; Reset with confirmation dialog; `beforeunload` warning; failed export keeps the form | Known-answer tests |
| LOC | EN/AR switch keeps the current tool and entered values; RTL layout; dates and numbers isolated in RTL text | Browser |
| EXP-01 | DOCX (RTL aware, draft table, footer with page number), XLSX (visible formulas, RTL sheet, print setup, formula-injection guard), print to PDF | Files opened with python-docx and openpyxl without warnings; XML parts well-formed |
| GOV-01 | Each tool shows ID, version, owner, last and next review, status; legal checkpoints labelled separately | Browser |
| DATA-01 | Nothing in URLs or storage by default; "Saved on this device" is opt-in with a warning and a delete button; privacy notice at `#about` | Browser |
| A11Y | Skip link, landmarks, labelled fields, error summary with `role=alert`, `aria-invalid`, live regions, native `<dialog>`, 44 px targets | Automated and manual by Claude only, see below |

Curated forms (all 40; 08-1 policy with legal-check marking and topic detection, 08-2 legal review with severity and overall-rating consistency, 08-3 handbook outline ranked by risk and effort, 10-1 headcount roll-forward with 10% variance flag and XLSX formulas, 10-4 people report with data dictionary and 2-page length check): 01-1 workforce plan with gap and budget check, 01-2 weighted role ranking, 01-3 backward hiring timeline with notice period and probation date, 01-4 sourcing funnel, 02-1 to 02-4, 03-1 interview guide with timed agenda and two-interviewer coverage check, 03-2 question set with sensitive-topic warning, 03-3 weighted scorecard, 03-4 decision record with ranking and salary-band check, 05-1..05-4 communications (word limits, privacy-pattern warning, owner required for delays, unapproved wellbeing promises blocked), 06-1..06-4 training (budget cap and +3-month behaviour check, competency grid, path length and no-guarantee warning, unverified-resource flags), 09-1..09-4 employee feedback (survey length and leading-question checks, pulse of 5, group-size rule that hides small groups from every figure, action plan max 3 within 90 days), 07-1..07-4 performance reviews (example required per rating, recency-bias check, goal checks, improvement-plan length), 04-1 to 04-4 onboarding, 08-4 policy register, 10-2 attrition, 10-3 diversity summary. The other 5 tools take their fields from the placeholders in the approved prompt and template.

## Not done, or not proven. These need people
1. **Official logo.** No logo file was supplied, so the header still uses text. Add the file and an `<img>` in `public/index.html`.
2. **HR and legal approval of every template, field list and legal checkpoint.** Owner is shown as "HR (owner to be assigned)". Review dates are placeholders from the existing site.
3. **Arabic review by a bilingual reader**, including professional HR terminology and the new interface strings.
4. **Tested in Word, Excel and a PDF reader.** Files open in python-docx and openpyxl, but not in Microsoft Word or Excel. Check long and mixed-direction text.
5. **Screen reader test (NVDA or VoiceOver), keyboard-only run, 200% zoom, iOS Safari and Android Chrome.** Only a 375 px emulation was checked.
6. **User testing with five HR users.** The task-time estimate on cards is intentionally absent.
7. **Performance budgets** (LCP, INP, CLS) have not been measured.
8. **No derived tools remain.** The generic placeholder-driven engine is kept only as a fallback for any new tool added to `data.js`; such a tool will have generic labels and only required/length validation until it is curated.
9. **P2 shared workspace** (accounts, server-side drafts, approvals, audit log) is not built, and the app does not claim it.
10. Spreadsheet "approved" status: the app only ever says Draft or Ready for review.

## Maintenance
* Content lives in `public/js/data.js`. Placeholders must match in English and Arabic; `npm test` fails if they do not.
* Curated tool definitions live in `public/js/tools.js` (search `CUR['`). Add a tool by adding a `CUR['MM-N']` entry.
* Regenerate sample files for manual Office checks: `node scripts/gen-samples.mjs <folder>`.
* Inventory: `docs/content-inventory.md`.
