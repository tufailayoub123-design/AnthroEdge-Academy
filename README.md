# AnthroEdge Academy

An independent anthropology study platform for UGC NET/JRF and UPSC Optional. The delivery includes the application, original teaching samples, generator sources, migration, tests and three worked import templates. The owner’s real quizzes and research files are intentionally excluded from source and from the deployed library.

## Start here

Visit **/admin** using the owner’s ChatGPT account. Check **Academy desk → Accounts**. Only the verified email configured in the server setting ACADEMY_OWNER_EMAIL can bootstrap the unique owner. The database binds this role to the stable account ID at the first matching request. Other signed-in accounts start as students. Changing an email later cannot replace an existing owner. Remove the bootstrap secret after verifying the owner row if desired.

The current hosting audience is owner-only. Resource publication and site visibility are separate controls. The outer access gate prevents anonymous visitors and external webhooks from reaching an owner-only deployment. When you choose to admit students, use the hosting audience control. Try a limited audience first and check the staff roles before enabling public access. The sample can run without app sign-in when the outer gate permits anonymous requests. Students can claim their browser’s progress after sign-in.

## Runtime and local setup

The application uses the Sites Vinext implementation of the Next.js App Router, React, TypeScript route components, JavaScript UI and server modules, Tailwind CSS, and lazy Three.js. Cloudflare D1 and private R2 are bound as DB and BUCKET. Authentication uses the host’s verified identity and its sign-in and sign-out routes. Account creation, verification, recovery and available identity providers are handled by the host. There is no separate academy password database, mail provider or Google OAuth client.

Use Node 24 and npm. From a clean checkout on a trusted computer, run the following from the project directory. Use a fresh local database. Do not run the first schema twice on the same database.

```sh
npm ci
npm test
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_academy.sql
npm run dev
```

For local **portable** development only, put ACADEMY_OWNER_EMAIL=seedy@sites.test in an untracked .dev.vars before starting the dev server. Navigate to the printed loopback URL and choose Sign in. The portable Vite plugin simulates one local identity on loopback. It is excluded from production builds. Use a separate browser profile for an anonymous test. Run the multi-user test suite for distinct owner, evaluator and student simulations. Never expose that development server or use the test email for a hosted site.

### Deploy privately

1. Use the existing Site repository for this project. If creating a separate Site, register it first, update its project ID in .openai/hosting.json and update the base URLs in app/sitemap.ts and the sharing metadata. Keep the DB and BUCKET bindings. Never deploy a standalone Worker that trusts client-supplied identity headers. A trusted gateway must strip untrusted identity headers and set them after authentication.
2. Configure the owner email as a server secret. Leave payment settings absent. Keep the outer audience restricted. Run the checks above and inspect the production build. The deployment artifact includes dist/client, dist/server and dist/.openai. The build copies the schema into dist/.openai/drizzle.
3. Push the source to the Site repository using its credential helper and save the matching build as a private Site version. The hosting service applies ordered migrations. Never edit an applied migration. Add new numbered files for future changes.
4. The first catalogue request seeds four original resources once, using lib/seed.mjs. Confirm your owner account, the sample test, private objects and the evaluation queue before inviting others. A code rollback does not roll back the database or uploaded objects.

## Publishing and imports

- **Materials** supports a private draft, student preview, scheduling, publication, duplication, version review and bulk status changes. A scheduled item becomes discoverable on the first catalogue request after its due time. The UI uses Indian Standard Time. Saving a replacement as a draft takes the current resource out of the catalogue. Publish the edited version directly when uninterrupted availability is needed.
- **Import questions** accepts the worked public/questions.csv, public/questions.xlsx and public/questions.json formats. Select the first worksheet. Keep A, B, C and D in source order. Spreadsheet answers use letters. Nested quiz JSON uses zero-based integer keys. A passage table uses an array of rows whose cells are strings or numbers. A note field is a stable resource ID. The editor lets you choose the resource and page without typing an ID.
- The restricted legacy importer parses one strict JSON object following const QUIZ in the quiz-app script. Uploaded HTML never runs. A ZIP accepts HTML and inert text, Markdown and JSON sidecars. Only HTML is processed. Limits are 12 MB input, 24 MB expanded and 32 ZIP entries. Imports of the same stems and option order are detected by a digest. The private JSON export retains sourceId and the original local question IDs. Always review prior to publication.
- Add a case study, comparison, scholar profile or model answer with the corresponding note category. The editor uses structured text with a formatting toolbar and preview. DOCX conversion extracts paragraphs. Rebuild complex layouts manually or use PDF. PDF search needs a text layer. Scans need OCR outside this app. PDF previews are separate shortened files created on save. Download permission controls the offered action, and cannot eliminate screen capture or browser copying.
- For a full writing task, enter the general prompt and rubric, then add sections. Put one question on each line and enter the count to attempt, marks and word target per question. A section with one compulsory question has one prompt and a count of one. Word counts are guidance. Typed question counts are checked on manual submission. The evaluator checks handwritten files and timed partial work.
- New NET attempts use a pinned resource version. The server stops accepting changes at the stored deadline. Open attempts finish on a timer request, or on the next access after a closed tab. Wait for Saved before leaving. Work entered offline must sync before the deadline. Waiting for a connection does not extend the timer. Use the printable offline paper only when export is enabled and solutions are released.

## Privacy and recovery

Server policies live in lib/server.mjs. Resource writes require editor or owner, site settings and accounts require owner, and only the owner or an assigned evaluator can return a grade. A student can access only their own attempts, answers and feedback. Private objects use five-minute access tickets bound to the visitor. Permissions are checked before a ticket is issued. An issued ticket can remain valid until expiry. The API uses same-origin checks, rate limits, file signature checks and a private object bucket. Do not share backups, environment values, authorization headers or object keys publicly.

1. Pause changes. Use **Admin → Backups → Download full backup** after updates and before releases. The browser ZIP export is intended for small installations with at most 120 MB of attachments. Keep dated encrypted copies in separate private locations, restrict access and test recovery. The export contains grades, messages and private submissions. It excludes secrets, transient tickets and throttle counters. Large sites need provider-level backups. Automatic scheduled exports are not connected.
2. Reconstruct an offline copy in a new directory using Python 3. Only use archives you trust.

```sh
python3 scripts/restore.py /private/path/academy-backup.zip /private/path/recovered
```

3. The script checks schema version, creates academy.db, runs an integrity check, writes rows.sql and extracts objects by UUID. Verify counts in the terminal and compare a sample of files. For a single content mistake use Materials → Versions instead.
4. For hosting recovery, provision an empty staging database with the migration applied. Import the data in rows.sql using an authorized database import, then put each object in the private bucket with its UUID filename as key. Restore the same identity namespace and verified settings. A different Site uses different identities and requires an explicit account mapping before access is enabled. A hosting operator with write access to both bindings is needed for a live restore. Test privacy, attachment access and scores before switching traffic. Keep the previous deployment available until verified.

## Optional payments and release checklist

Only test credentials with an rzp_test_ key are accepted. Settings are listed in .env.example. Use the same INR price and expiry for all resources sharing one bundle identifier. Use a test gateway and configure the webhook URL /api?op=webhook for payment_link.paid and refund.processed on a reachable, approved test deployment. The server checks the raw-body HMAC and captured INR amount. The dashboard shows transaction records. A returned browser URL never grants access. No live checkout path is enabled. Verify signed callbacks, refunds, expiry and reconciliation in the payment sandbox before any commercial deployment.

Before opening enrolment, validate the email match and recovery flow with your hosting account, conduct multi-user and load tests, check scan accessibility and content rights, review privacy and retention notices for your audience, and test uploads on the target phone browsers. The short outline is an editable academy taxonomy. The official source URLs and 18 December 2026 check date are stored in lib/defaults.mjs. There are no invented PYQs, ranks, reviews or candidate numbers.

## Credits and reproducibility

Original procedural geometry, illustrations and source generators are under art. The handaxe has baked lighting. The vessel and family diagram are illustrative teaching models. The site uses locally bundled Source Serif 4 and DM Sans, Lucide icons, Three.js, KaTeX and PDF.js. The bundled worker includes its license. See package-lock.json for exact versions. Test coverage and known limits are in TEST-RESULTS.md.



## Controlled Phase 1 owner dashboard

Work on `phase/1-owner-dashboard` is restricted to Phase 1. The existing site and `/admin` tools remain; `/owner` adds owner-only database reporting. Course locking is Phase 2 and has not been started. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md), [owner approval protocol](docs/development/OWNER_APPROVAL_PROTOCOL.md) and [Phase 1 owner guide](docs/development/PHASE_1_OWNER_GUIDE.md).

This phase adds no database migration, new payment integration or production deployment. Missing later-phase schema is displayed as unavailable, not invented data. Test/legacy payments are not certified live revenue.

Verify with `node --test tests/owner-dashboard.mjs tests/pyqs.mjs tests/pyq-worksheet.mjs`, `npm test`, `npm run build`, and the isolated browser checks in `.github/workflows/phase1.yml`. Never use the local-development identity mechanism on a public host. Keep the existing Site identity gateway and DB/BUCKET bindings.

Do not start another phase or publish to production without explicit owner approval.
