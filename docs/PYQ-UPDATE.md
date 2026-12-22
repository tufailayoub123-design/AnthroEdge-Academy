# Previous-year questions update

## What this update adds

The existing `/pyqs` route now opens a responsive examination column. UGC NET PYQs is first, followed by WBSET, JKSET, Kerala SET, Other PYQs and All PYQs. UGC NET contains separate June 2026 and December 2026 cards. Search, year and paper filters preserve the other published papers and their existing test URLs.

No original resources, uploaded files, student records or examination attempts are deleted or replaced. This feature uses the existing public catalogue and quiz engine. Source checkpoint before the PYQ work: `a5799e295b5859ba642cce2e5d5c467e5c223ed7`.

## June 2026: interactive, ungraded practice sheet

Choose **UGC NET PYQs -> Start June practice sheet**. The source is NTA's Anthropology and General Paper dated 30 June 2026, Shift 1:

https://nta.ac.in/Download/ExamPaper/Paper_20261106163116.pdf

The page provides an official PDF viewer and an independent answer sheet for questions 1-150. Select the option numbered in the PDF, move between questions, mark questions for review, clear an answer, save, finish, resume editing or export your answers as JSON. General Paper covers 1-50; Anthropology covers 51-150.

This is **not a fully digitised, automatically scored quiz**. The source PDF is read alongside the answer sheet. Selecting a question number does not scroll the external PDF. No answer key has been imported into this worksheet, so no marks or correctness claims are generated. The official final-key archive exists; it still needs to be matched to the exact question/option IDs before graded content is published:

https://ugcnet.nta.nic.in/document-category/archive/

Answers are written to the existing database through the identity-scoped `remember` endpoint. Registered students can reopen their account-based answers; guest responses belong to their browser session. Wait for **Saved** before leaving. Use one editing tab or device at a time. Export before resetting or clearing browser data. Worksheet completion is separate from the scored examination-attempt records.

If a device cannot display NTA's external PDF, use **Open official paper in a new tab**. External availability and embedding restrictions remain outside the academy's control.

## December 2026

A separate December 2026 card and filter are implemented. Verified December questions and their answer key have not been imported. The card explicitly says the verified paper and key are pending. It does not display an earlier paper or original practice questions as December 2026 PYQs.

## Publishing fully scored papers

Use the existing administration tools to create/import a mock test. Enter a recognised UGC NET title/category, year `2026`, session `June` or `December`, correct paper tags, the HTTPS source and verified questions/answers. Review the question-to-answer mapping before setting the verified flag and publishing. Use WBSET/JKSET labels for those papers even where they share NET syllabus tags. Published scored papers automatically appear in the appropriate category/session and open through the existing practice/timed-test/resume/feedback system.

The UI counts only published, non-sample records with a year and source. It does not create fictitious question counts or treat a PDF-only resource as a scored quiz.

## Routes after deployment

- `/pyqs?exam=ugc-net`
- `/pyqs?exam=ugc-net&session=june-2026`
- `/pyqs?exam=ugc-net&session=june-2026&mode=worksheet`
- `/pyqs?exam=ugc-net&session=december-2026`
- `/pyqs?exam=wbset`
- `/pyqs?exam=jkset`

## Verification and deployment

`tests/pyqs.mjs` covers category order, separate sessions, source validation, filters, deep links and compatibility with existing public metadata. `tests/pyq-worksheet.mjs` covers valid choices, ungraded exports, actual database persistence and account isolation. Browser checks cover navigation, save/reload, review flags, completion, export and desktop/touch viewport layout. They deliberately do not depend on NTA's remote PDF availability and do not certify physical iPad/iPhone Safari devices.

The initial CI run passed 12 unit/database tests, the existing academy acceptance checks and the production build, but its browser installation failed because an unpinned runner used an unsupported OS. The workflow was corrected to pin Ubuntu 24.04 and fail on any piped command error, with an explicit passing browser-results-file check. Use the latest `Verify and connect PYQ hub` run and its artifact for browser-verification status; do not treat the initial green job indicator as evidence that browsers ran.

These are repository changes, not confirmation of a live deployment. No new database migration is needed for the PYQ feature itself. Deployment must use the existing Sites hosting project and preserve its database/storage bindings. Do not apply unrelated CMS migrations or reset student data just to publish this navigation change. The hosting deployment capability was not available through the connected tools used for this update.
