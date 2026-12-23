# Phase 1 owner dashboard guide

This phase adds a protected owner overview to the existing academy at `/owner`. It is not a replacement website or a declaration that later course/payment/editor modules are complete.

## Sign in
Use the existing Site sign-in and already-configured owner account. No shared administrator password was created. The owner is recognised by the existing server identity and `ACADEMY_OWNER_EMAIL` bootstrap configuration. Do not paste credentials into chat or publish them in source. Staff and student accounts cannot view this dashboard.

## Inspect the dashboard
After opening the authorised preview, append `/owner`. The header must show Owner only. The overview reads the database, not demonstration figures. Empty records display zero; missing course storage and unverified live revenue display Unavailable. An empty new testing database is normal and is not a copy of production students.

From/Through dates include full calendar days in IST. Choose an examination category, a course when existing course records are present, or a student status, then select Apply filters. Remember filters saves the applied selection to your account and restores it on reload or another device using the same account. Reset returns to the latest 30 calendar days. Refresh reruns the report.

Active students means recorded reads, mock attempts/submissions or written-answer activity during the period. It does not mean logged-in visitors. Enabled account status is shown separately. Staff and guests do not count as registered students. Guest mock attempts are shown separately.

Recorded paid/free classification comes from existing non-refunded order records; it is not proof of a live payment. Monthly rows use order-creation month because settlement timestamps do not exist in the baseline. This release neither charges students nor activates a payment gateway. Live revenue is deliberately not certified.

Course reports read only actual course rows if present, ranking by active manual enrolments and then attempts. No mock test is relabelled a course. Only direct course-product orders are attributed as course revenue; shared-resource and bundle payments are not arbitrarily split. A student can match a course cohort because of historical learning or purchase records even without a current access grant.

Recent transactions and administrative activity have Previous/Next controls. Exports explicitly say this page and contain only those rows. CSV amounts are in paise and timestamps in Unix milliseconds. Monthly export covers displayed monthly rows. Keep downloaded reports private. Administrative logs use the date range only; other filters do not suppress unrelated audit events. Audit actor roles reflect current account roles because historical actor-role snapshots were not recorded by the original application.

## Existing management tools
Choose a management section in the left menu. Where a working tool already exists, Open existing tool takes you to it. Notes, question banks, mocks, PYQs, accounts, settings, analytics, backup export and the support inbox are preserved. Existing settings/material saves may affect published content immediately; Phase 1 does not rewrite their workflow.

Where a tool belongs to a later phase, its screen names that dependency. Manage Courses does not offer a nonfunctional Lock button. Course access and advanced locking are Phase 2, not included here. A menu label does not claim a later module is finished.

## Test before approving
1. Sign in as the owner and open the provided staging dashboard. Verify counts against records you know.
2. Apply dates, an examination and student status. Check that attempts/transactions change appropriately.
3. Remember filters, reload, and confirm they remain.
4. Export a report and verify it contains only the displayed page and correctly labelled amounts.
5. Open Notes, Mock Tests and Previous Year Questions; verify older links still open.
6. Open Manage Courses and confirm it says Phase 2, with no simulated locking controls.
7. Use a private window or student account to open `/owner`. It must not show owner figures. Sign out after testing private data.
8. Check phone and tablet layouts, including touch controls and report-table scrolling.

## Preview, deployment and rollback
No public URL is created by committing code. Apply the Phase 1 branch only in the existing Site's authorised editing/staging environment. Preserve the existing URL, project ID, audience, verified identity gateway, D1 database and R2 bucket. Do not expose the Worker directly because it relies on trusted hosting identity headers.

Phase 1 adds no database migration. Do not run future CMS migrations merely to populate empty course widgets. Back up production separately before an eventual approved release. Source backup `backup/pre-phase-1-owner-dashboard-2026-12-23` points to `44345e99847e12b2862b97327d2a48f718ccc0c9`. Roll back application source to that checkpoint in staging if needed; this does not restore or overwrite student data.

Production deployment and Phase 2 development require separate explicit owner approval. When preview hosting is unavailable, the source bundle and test evidence are the fallback, not a fictitious live preview.
