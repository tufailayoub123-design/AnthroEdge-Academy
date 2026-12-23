# Authoritative owner approval protocol

Owner: Tufail Ayoub. Adopted 23 December 2026 for the EXISTING AnthroEdge Academy.

The separately typed phase-wise protocol overrides the older master attachment wherever they conflict. There are 13 phases, named in MASTER_REQUIREMENTS.md. Only Phase 1 is currently authorised. Do NOT implement course locking, payments or any other next phase until the owner explicitly approves that phase. Existing code from earlier sessions is a baseline, not evidence of verified completion or permission to activate it.

Before each phase: state its number/name, scope, preserved functionality, expected changes and completion criteria; make a recoverable source checkpoint, then perform routine authorised work without repeated confirmation requests.

After each phase: integrate frontend/backend/database; test functionality, security, regression, build and desktop/tablet/phone layouts; fix defects; save a meaningful Git checkpoint; update DEVELOPMENT_PROGRESS.md; deploy only to secure staging/preview if access permits. Never invent a preview link. If hosting access is absent, provide verified source and exact deployment instructions. No production update before owner approval of the preview.

Report: Phase; Status (Completed and verified / Partially completed / Blocked); Features implemented; Existing functionality preserved; Testing results; Actual updated preview; Actual dashboard link if available; Beginner testing instructions; Known issues; Completed phases / 13; Next phase and scope.

STOP after reporting. Do not start the next phase automatically. When a phase is genuinely completed and previewed, ask the owner to inspect it and choose Continue to Phase N+1, Modify current phase, Fix an issue or Roll back. Never use the word completed if verification or required work is still missing. While preview is blocked, request current-phase review/deployment only, not new-phase approval.

Preserve original requirements, current phase, verified and pending work, approval state, changed files, migrations, commit references, preview link or absence, tests, issues and exact next task in DEVELOPMENT_PROGRESS.md. On Resume development, read it and inspect branch/worktree state before changing anything.

No replacement website, data/content deletion, fake controls, exposed secrets, invented testing, unapproved charges, ownership transfer, repository-visibility change, activation of live payments or untested production deployment. Database/object backups are separate from source checkpoints and must never be falsely claimed.
