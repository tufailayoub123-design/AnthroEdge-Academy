# AnthroEdge Academy development progress

Updated: 23 December 2026. Owner: Tufail Ayoub.

## Current phase, status and owner approval
- Current phase: **Phase 1 - Complete Owner Dashboard**.
- Status: **Partially completed**. The implemented dashboard, frontend/backend integration and automated verification have passed. The required hosted private preview and owner acceptance remain blocked by unavailable existing-Site preview/publishing access in this chat.
- Owner authorisation: Phase 1 only. Phase 2 is NOT approved or started. Production publication is NOT approved and was NOT performed.
- Overall accepted/completed phases under this protocol: **0 / 13**. Phase 1 remains open until its preview can be reviewed. Earlier feature-branch work is preserved, not retroactively marked complete.
- Master scope: `docs/development/MASTER_REQUIREMENTS.md`, preserving the owner-supplied requirements with normalised formatting. It is not a byte-for-byte copy of the uploaded text.
- Controlling workflow: `docs/development/OWNER_APPROVAL_PROTOCOL.md`. The latest typed approval protocol overrides the attachment's older automatic-progression/course-locking instructions.

## Recovery and source references
- Existing source checkpoint: `backup/pre-phase-1-owner-dashboard-2026-12-23` at `44345e99847e12b2862b97327d2a48f718ccc0c9`.
- Working/review branch: `phase/1-owner-dashboard`.
- Integrated route/API commit: `1c83189c6e7fd886843bfed118e33a454bf84705`.
- Final tested implementation: `43a6d0538dced0fc80208c4b116b3288f510508e`.
- Final verification: https://github.com/tufailayoub123-design/AnthroEdge-Academy/actions/runs/51318078512
- Verification artifact: `phase1-owner-verification`, ID `17655683456`. Source commit and clean-worktree evidence are included. GitHub artifact retention is seven days; preserve the downloaded handoff separately.
- Review checkpoint label: `checkpoint/phase-1-owner-dashboard-review-2026-12-23`.
- Main and the earlier feature branch were not updated by this phase. No force push, production deployment, ownership transfer or sharing/billing change was performed.
- These are SOURCE checkpoints, not production database or uploaded-object backups. No production database/R2 backup has been created in this phase.

## Implemented Phase 1 functionality
- Protected `/owner` route and owner-only navigation, reusing the existing hosting authentication.
- Backend `owner-dashboard` permission enforcement; unauthorised roles and disabled accounts are rejected. Existing origin/header checks and no-store/noindex responses remain.
- Actual database counts for registered, enabled, active and new students, recorded paid/free cohorts, mock attempts, guest attempts and recorded refunds.
- Read-only test/legacy transaction reports, monthly grouping, course-linked statistics and recent learning/administrative activity. Live revenue is explicitly unavailable when it cannot be certified.
- IST date-range, course, examination-category and student-status filters. Course filters read existing optional tables only; missing schema is labelled unavailable instead of inventing courses or zero totals.
- Owner filter preferences persist in the existing database and restore on reload. No essential reporting preferences rely on localStorage.
- Paginated transaction/audit records and CSV exports with formula neutralisation.
- All 25 requested management sections are discoverable. Existing working tools have real links. Future-phase functionality has explicit dependencies, not simulated Lock/Save/Payment controls.
- Existing administration links initialise the requested tab/material filter. Notes, exams, question banks, PYQs, settings, accounts, backup export and support tools are preserved.
- Responsive desktop/tablet/phone layout, touch controls, report-table scrolling and accessible focus states.
- Malformed JSON request bodies now return validation errors rather than server exceptions.

## Preserved functionality and data
The existing application, branding, homepage, educational material IDs, public route structure, notes, quiz/attempt flows, PYQ hub, June answer worksheet, uploads, written-answer review, student records, payment test mode and original administration remain in the reviewed source. Regression tests exercised the original import, publication, exam timing/scoring, file access, evaluator, daily-answer and backup paths. No production records were read or modified. Preservation of actual live records still requires verification in the authorised Site preview, not an inference from CI fixtures.

## Files changed in Phase 1
New: `lib/owner-dashboard.mjs`, `app/owner-dashboard.jsx`, `app/owner-dashboard.css`, `scripts/integrate-phase1.py`, `tests/owner-dashboard.mjs`, `tests/owner-browser.mjs`, `scripts/owner-browser-test.sh`, `.github/workflows/phase1.yml`, `DEVELOPMENT_PROGRESS.md`, and files under `docs/development/`.
Integrated existing files: `lib/server.mjs`, `app/academy.jsx`, `app/admin.jsx`, `README.md`.
The integration script validates source anchors, applies only Phase 1 and is idempotent. It does not run the previous CMS integration script or activate later-phase modules.

## Database migrations
**None.** Reports use existing tables. Optional owner preferences use the existing `private_state` table. Reports do not write courses, accounts, orders, attempts, educational content, access grants or audit records. Test databases are isolated fixtures/local D1, never production data.

## Final verification results
Final workflow run `51318078512` completed successfully for tested commit `43a6d0538dced0fc80208c4b116b3288f510508e`.
- 12 owner-dashboard tests passed: real counts; exact scope links; status cohorts; missing schemas; IST boundaries; owner/role/suspension/origin checks; malformed/injection input; database-persisted preferences; read-only preservation; pagination; safe CSV; navigation/dependencies.
- 12 existing PYQ/worksheet regressions passed. Combined unit/regression result: **24 passed, 0 failed**.
- All 5 original academy acceptance groups passed, including private file access, question publication/scoring, deadlines, resume/timeout, guest/evaluator permissions, unsafe import rejection, daily answers and owner-only backup access.
- The unchanged dependency installation and production build passed. Existing non-blocking dynamic-import/route-classification warnings remain; a successful build is not a production deployment.
- Real local-application browser checks passed: anonymous denial, owner overview, 25 management sections, filters, saved preferences after reload, CSV download, later-phase dependency screens and original Notes/PYQs navigation.
- Chromium desktop 1440x1050, tablet 820x1180 and phone 390x844 checks passed with no horizontal page overflow; touch Reset controls were exercised. Updated screenshots were visually reviewed.
- The integration script was run twice and produced identical results.
- Fixed during verification: deeply nested report-query expansion failing in the newer CI database runtime; dashboard heading contrast inherited from the site's global header style. Tests were retained and the full workflow rerun after fixes.
- NOT verified: hosted preview, real production identity/data, physical iPhone/iPad Safari, large-scale load or live payments.

## Preview and dashboard links
- Actual private preview: **not available; not deployed**.
- Actual newly deployed owner-dashboard link: **not available**. Implemented route is `/owner` only after the build is applied in an authorised preview.
- Existing production website, NOT a Phase 1 preview: https://anthroedge-academy.broadriver16.chatgpt.site/
- Preserve project ID `appgprj_6b24f16ed98c81919057e134a0276d2f` and its existing database, storage and sharing settings.
- Available tools can edit GitHub and run CI, but do not provide this Site's preview/publishing capability. No unrelated hosting service was substituted.
- Best available fallback: reviewed source branch, source/update package, complete verification evidence and `docs/development/PHASE_1_OWNER_GUIDE.md`.
- In the existing Site-connected editing environment, save a version and review the private preview BEFORE publication. Deploying an update to an existing Site changes the live version; do not do that without owner approval.

## Known dependencies and limitations
Course creation, advanced locking and access management remain Phase 2. Advanced website/content editing remains Phase 3; extended roles/security Phase 4; live payments/subscriptions/coupons Phase 5; other modules retain their phase gates. Existing menu links do not certify future enhancements.

Payments in the original handler are sandbox-only, and historical rows lack live/test provenance and settlement timestamps. Recorded monetary amounts are labelled test/legacy; no real revenue is claimed. Active students means recorded learning activity, not logins. Course attribution uses current relationships, not a historical accounting ledger. Shared resource/bundle income is not arbitrarily attributed to courses. Audit filtering is date-only.

Reports are separate read queries, not a transactionally consistent accounting snapshot. Filter choices cap at 500; course report at 50; recent learning at 12; transactions/audit paginate 12 rows. Filtered scopes over 10,000 resources require narrower filters instead of returning partial totals. No production capacity certification has been performed.

## Phase plan
1. Complete Owner Dashboard: implementation verified; private preview/owner acceptance pending.
2. Course Management and Access Control: NOT started, owner approval required.
3. Complete Website Editor: pending.
4. User Management and Security: pending.
5. Payment and Monetisation System: pending.
6. Advanced Examination Management: pending.
7. Student Learning Dashboard: pending.
8. AnthroEdge Exclusive Learning Features: pending.
9. Media, PDF and Video Management: pending.
10. Communication and Marketing: pending.
11. Business Management and Legal Pages: pending.
12. Security, Performance and Reliability: pending.
13. Testing, Deployment and Final Handover: pending.

## Exact next development task and stop gate
**Remain in Phase 1.** Open the existing Site in its authorised editing environment, compare the current source, preserve a recovery version, apply only this verified Phase 1 change, and provide a private owner-review preview plus its `/owner` link without publishing production. Test with the owner's actual permitted preview records and accounts. Update this file with the real preview URL, findings and owner acceptance. Fix requested Phase 1 issues and repeat verification as needed. Only after an explicit owner approval such as "Continue to Phase 2" may Phase 2 begin. Do not restart the website, rerun unrelated CMS migrations, change hosting/sharing settings or infer approval from silence.
