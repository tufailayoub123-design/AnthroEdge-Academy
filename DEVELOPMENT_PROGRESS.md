# AnthroEdge Academy development progress

Updated: 2026-12-23. Owner: Tufail Ayoub.

## Authoritative requirements and approval
- Full original master requirements: `docs/development/MASTER_REQUIREMENTS.md` (unchanged uploaded text).
- Strict approval protocol: `docs/development/OWNER_APPROVAL_PROTOCOL.md`. It overrides the attachment's earlier automatic-progression and start-course-locking instructions.
- Current phase: **1 - Complete Owner Dashboard**.
- Status: **In progress**. Local functional/security tests pass; full build/browser/staging verification pending.
- Owner permission: Phase 1 implementation only. Phase 2 NOT approved. Production deployment NOT approved. No hosting/billing changes authorised.
- Overall completed phases: **0 / 13** under the new acceptance protocol. Prior feature-branch work is preserved but not retroactively marked complete.

## Source checkpoints
- Original production-source branch `main`: `5599e0cf4610150c0afacd66d6fdbd484578fded`.
- Existing feature baseline: `44345e99847e12b2862b97327d2a48f718ccc0c9`.
- Remote recovery branch: `backup/pre-phase-1-owner-dashboard-2026-12-23`, points to that baseline.
- Working branch: `phase/1-owner-dashboard`, created from that baseline.
- Phase completion commit: pending final verification. Source checkpoints are NOT database or object-storage backups.

## Phase plan and gates
1. Complete Owner Dashboard - in progress.
2. Course Management and Access Control - pending owner approval; advanced locks, pricing, validity, access types, grants.
3. Complete Website Editor - pending; visual site and academic content editing.
4. User Management and Security - pending; expanded roles, authentication and student management.
5. Payment and Monetisation System - pending; verified checkout, enrolments, coupons.
6. Advanced Examination Management - pending; exam engine, question types and analytics.
7. Student Learning Dashboard - pending.
8. AnthroEdge Exclusive Learning Features - pending.
9. Media, PDF and Video Management - pending.
10. Communication and Marketing - pending.
11. Business Management and Legal Pages - pending.
12. Security, Performance and Reliability - pending.
13. Testing, Deployment and Final Handover - pending.

## Implemented in Phase 1 (local verification)
- Separate `/owner` route and owner-only navigation using existing verified hosting identity.
- Server-enforced owner-only `owner-dashboard` API, no-store/noindex responses and existing origin/header protection.
- Real counts for registered/enabled/active/new students, recorded paid/free cohorts, attempts, guest attempts and refunds.
- Actual test/legacy transaction totals, monthly groups and direct course-product attribution. No invented live revenue.
- Course counts and active grants read existing optional tables when present. Missing schema is unavailable, not zero; no later-phase migration is applied.
- IST date, exact course/resource relationships, examination-paper category and student-status filters.
- Server-persisted owner filter preferences, bounded report pages, CSV exports with formula neutralisation.
- Recent learning events and administrative audit logs.
- All 25 requested management sections are listed. Existing tools have real links. Missing future functionality has explicit phase dependencies and no fake save/lock/payment buttons.
- Existing admin deep links initialise the correct tab and material filter.
- Malformed JSON/object bodies now return validation errors instead of a server exception.

## Preserved baseline
Original site/project identity, branding, homepage, files, notes, PYQ hub and June worksheet, resource IDs, quiz/attempt routes, original admin, student records, scores, payment test mode, database and bucket bindings. Dormant CMS files from previous work are not activated as a new phase. No production database has been accessed or changed.

## Changed files
`lib/owner-dashboard.mjs`, `app/owner-dashboard.jsx`, `app/owner-dashboard.css`, `scripts/integrate-phase1.py`, `tests/owner-dashboard.mjs`, `tests/owner-browser.mjs`, `scripts/owner-browser-test.sh`, `.github/workflows/phase1.yml`, this progress file, owner guide/protocol/master requirements, README.
Integration modifies only `lib/server.mjs`, `app/academy.jsx` and `app/admin.jsx` through checked source anchors. It does not invoke the earlier CMS integration script.

## Database changes
**None.** Existing tables are queried. The only new persisted user data is the owner's optional filter preference in existing `private_state`. No educational material, account, purchase, attempt or access grant is rewritten by reports. Tests use isolated SQLite/D1 fixtures, never production records.

## Verification so far
- `node --test tests/owner-dashboard.mjs`: 12/12 passed locally after fixes.
- `node --test tests/pyqs.mjs tests/pyq-worksheet.mjs`: 12/12 passed locally.
- JSX syntax validation: new owner UI and modified academy/admin passed.
- Re-running the integration script: idempotent.
- Existing full acceptance suite: pending dependency installation/CI.
- Production build: pending CI.
- Desktop/tablet/phone browser workflow: written; not yet run successfully.
- Real hosting authentication, production data, real devices and public/staging deployment: NOT verified.

## Preview and hosting
- Existing production URL (not a Phase 1 preview): `https://anthroedge-academy.broadriver16.chatgpt.site/`.
- Existing project ID: `appgprj_6b24f16ed98c81919057e134a0276d2f`.
- Secure staging URL: **unavailable; not deployed**.
- New dashboard deployed URL: **unavailable**. Intended path on an authorised preview is `/owner`.
- No Sites publishing connector is available in this chat. Plugin search returned other hosts, which must not be substituted for the existing site or incur charges.
- The live page could not be inspected with the web fetch tool. Do not infer that production matches the feature branch.

## Known limits and definitions
Payments are sandbox/test-only in the existing handler, and historical orders lack live/test provenance and settlement timestamps. Live revenue is unavailable, not assumed zero. Active learning means existing read/attempt/writing records, not logins. Course-linked history uses current course resource associations; totals are not a financial audit. Reports are not transactionally consistent snapshots. Options cap at 500; course reports at 50; recent learning at 12; transactions/audit paginate 12 rows. Physical mobile-device certification and load testing are pending. Advanced course, editor, payment, lecture, subscription, coupon, notification and full restoration tools remain in their assigned phases.

## Exact next task
Persist Phase 1 source, protocol and requirements to `phase/1-owner-dashboard`; run the dedicated Phase 1 build/acceptance/browser workflow; fix any failures in this phase; record actual run/commit references and evidence. Seek authorised existing-Site staging access only if available. Then give an honest phase report and stop. **Do not begin Phase 2 or deploy to production.**
