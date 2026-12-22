# Acceptance record · 18 December 2026

The tests below distinguish browser checks from server-handler tests using SQLite and a private in-memory object store. The acceptance script calls the same handlers used by the Site. The local preview uses Cloudflare’s local database.

| Request | Observed result |
| --- | --- |
| Bad spreadsheet row, private preview, publication and PDF note link | Passed at parser and API level. The harness imported a CSV with an invalid letter, confirmed the error, corrected it to A, reviewed the private draft, checked duplicate rejection, published both resources and fetched the linked PDF as the student. The staff click sequence was not independently replayed on the live host. |
| Original legacy quizzes | Passed for both standalone files and the combined ZIP. Each produced 100 questions, 10 passage items carrying tables, 7,200 seconds and 200 marks. Deep comparison matched all options, numeric answers, passages, table cell types, metadata, IDs and ordering. No real files were published. |
| Browser study path | Passed in a 390 × 844 layout in desktop Chromium. Started practice, chose A using the keyboard, confirmed the answer, observed feedback, opened page 1 of the linked note and checked the resume action. Desktop and tablet layouts were also inspected. This was a viewport simulation, not physical phone testing. |
| Timing and scoring | Passed. A marked response survived a browser refresh with a continuously decreasing timer. The handler test checked that keys were absent, advanced the deadline to expiry, rejected a late edit, retained the original version and returned the same result after another submit. The three-item case scored 2/6 with 50% accuracy. |
| UPSC privacy | Passed at API level. A PDF fixture followed the handwritten upload path. The assigned evaluator could retrieve it and return 7/10 with comments. The student saw the grade and model, and resubmission linked to the prior version. A second student could not read the answer, grade, file, ticket or admin data. No real student records were used. |
| Mobile and fallback | Mobile menu tap retested after a fix. The preview browser had WebGL disabled. Its static image, teaching hotspot and links worked. The geometry was checked offline. Live WebGL interaction, device reduced-motion override, touch hardware and every visible control were not individually verified. |
| Other checks | Failed MIME/signature, malformed quiz literal, unsafe ZIP path, nested archive and executable entry rejection passed. Guest session, persistent daily answer, owner-only backup, attachment retrieval and offline database reconstruction passed. The production build and TypeScript shell checks ran. The JSX and JavaScript business modules are tested at runtime, not fully statically typed. |

## Re-run

Run npm test with Node 24. For the original-file checks, run the following with a private directory containing Mock15.html, Mock16.html and Mocks15-16.zip. The script expects those exact filenames.

```sh
node tests/originals.mjs /private/path/to/originals
```

To verify the backup with synthetic data, set FIXTURE_ZIP to a fresh private ZIP path when running npm test. Run the restore script described in README.md. A test restore reconstructed four accounts, six resources, seven versions, three attempts, two submissions and two objects.

## Still to validate

Hosted identity and role assignment with independent real accounts, managed email recovery, full browser editing and export workflows, device-specific WebGL and reduced motion, PDF search on varied scans, complex DOCX and XLSX input, interrupted-network replay, scheduled publication and payment sandbox callbacks need further end-to-end checks. Live checkout is disabled and no gateway credentials were supplied. Bulk data migrations and live disaster recovery are outside these local tests.

