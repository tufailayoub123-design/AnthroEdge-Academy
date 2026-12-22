# AnthroEdge Academy: owner CMS guide

## Status and access

This update extends the original academy application, database and private file storage. It does not create a replacement website. A GitHub commit is not a production deployment. The new dashboard becomes available only after the original hosting project receives the matching application update and additive database migration.

Dashboard after deployment: https://anthroedge-academy.broadriver16.chatgpt.site/admin

Existing administration tools remain at `/admin/academy`. Sign in using the verified account that matches the server's `ACADEMY_OWNER_EMAIL` setting. An already-established owner is bound to its stable account ID; changing the email setting does not replace that owner. There is no new shared administrator password. Never paste passwords, private API keys or database credentials into chat or commit them to GitHub.

## Before deploying

The `backup/pre-cms-2026-12-22` branch preserves original source commit `5599e0cf4610150c0afacd66d6fdbd484578fded`. This is a CODE recovery checkpoint, not a production database or uploaded-file backup.

Pause editing and download the existing dashboard's complete private backup. For larger installations, use authorised database and object-storage exports. Store the archive encrypted, outside this repository, and verify recovery in a separate staging environment. No production data backup is created merely by committing this release.

Keep the original hosting project, `.openai/hosting.json`, DB binding and BUCKET binding. Apply only the NEW ordered migration `drizzle/0001_owner_cms.sql` to an existing database, using the host's migration mechanism. Do not rerun the initial schema, reset the database, replace student identities or seed over existing records. Deploy the matching application through the original host, preferably to a private staging version first. Run the existing tests, CMS regressions, build and browser tests before deployment.

The app trusts identity headers supplied and filtered by its hosting gateway. Do not expose a standalone Worker that accepts those headers directly from visitors. GitHub access alone does not supply the hosting dashboard, production D1/R2 bindings, owner configuration, email-provider account or payment-provider credentials. Those services require an authorised connection or hosting operator.

Verify the owner, a restricted editor, a student and an anonymous visitor separately. Check old published links, a real uploaded PDF, existing test attempts, student access restrictions, saved drafts and restoration. A code rollback alone does not restore database contents or uploaded objects.

## Dashboard navigation

The owner desk combines new visual pages, appearance editing, course organisation, editor permissions, media management and student access with the academy's existing notes, examinations, PYQs, analytics, payment records and backup tools. The overview shows actual saved documents, published documents and pending reviews. It does not invent traffic or sales data.

## Edit your homepage and create pages

Open **Edit Website**, then **Edit homepage**. The first draft contains an **original homepage** section that retains the established layout and learning features. Add sections around it or rearrange it deliberately. Nothing replaces the live homepage until you publish. Its internal components are not all independently draggable; hero text, navigation and legacy homepage section order are edited through Website Appearance.

Choose **Create page**, give it a title and choose a URL such as `/about-anthropology`. Published or scheduled URLs cannot be renamed while those versions are active. Reserved academy routes cannot be overwritten. Create a separate page for a different address.

Select a section and click its text to edit. Click outside the text to commit that edit. The settings panel changes font, size, colour, alignment, background, gradient, width, padding, margins and image size/position. Supported sections include headings, paragraphs, highlighted information boxes, images, buttons, tables, approved video embeds and existing-resource card grids.

Use drag handles to reorder sections, or **Up** and **Down** on phones, tablets and keyboards. Duplicate, hide and delete change the draft. Undo and Redo retain up to 50 editor steps in the current session. Use database version history for durable recovery.

### Drafts, preview and publication

**Autosave** writes valid drafts to the database after editing pauses. Wait for **Saved draft v...** before leaving. Errors leave unsaved text in the open editor, but closing or refreshing can lose unsaved changes. Essential content is not stored only in localStorage. An outdated editor cannot silently overwrite a newer saved revision.

**Preview** displays saved drafts at desktop, tablet or mobile widths. Full-site preview also applies the saved appearance draft for authorised design editors. Course preview checks course-editing permission separately. Sharing a preview URL does not grant students access. Preview uses the editor's permissions; it is not an exact impersonation of a student account.

**Publish** makes the selected saved revision public. **Schedule saved version** pins that revision, so later edits remain drafts. Times are entered in IST. Scheduled publication becomes effective on the first applicable site request at or after the due time; this update does not install an independent scheduled publication worker.

**Unpublish and cancel schedule** removes the live document without erasing history. **Version History → Restore as draft** creates a new revision. **Recycle bin → Restore as draft** recovers deleted content without automatically publishing it.

## Appearance, menus and announcements

Open Website Appearance or Announcements, then Edit website appearance. Change branding, hero text, navigation, announcement, footer, contact text, social links, logo, favicon, fonts, light-theme colours and button/card corners. Save and publish the theme separately from pages.

Navigation uses one `Label|path` entry per line, without an initial slash. Example: `Courses|courses`. Social links use `Label|https://address`. Choose uploaded images for logo and favicon. The established dark theme remains available, but a fully independent dark-colour designer is not included.

The old Website Settings screen retains immediate-save taxonomy and site controls. Use the new appearance editor for draft-preview-publish changes. Published theme fields override corresponding old appearance fields.

## Notes, mocks, question banks and PYQs

The existing authoring tools remain accessible from the owner menu and `/admin/academy`. Existing material IDs, imports, attachments, test scoring, student attempts and pinned examination versions are retained.

Saving a replacement draft of published material now keeps the previous live revision available. Publish switches to the chosen revision. Explicit Unpublish removes it from the catalogue. An examination already started continues using the version it started with.

The existing notes editor remains a structured-text editor with formatting tools and preview. It is not yet a Google Docs or Word-equivalent rich-text editor. The existing examination engine uses one correct option index per question. Genuine multiple-correct scoring and option randomisation are not added by this update. Do not advertise a single-answer question as a multiple-answer examination.

Question-bank permissions and mock-authoring permissions are distinct. Where an existing question-bank action changes a whole mock, mock-management permission is still required. A complete independent question-bank publication workflow remains to be implemented.

## Courses and access

Use **Manage Courses → Create course**. Set a description, Free/Members/Paid label, INR price, thumbnail and optional expiry. Add units and chapters/subtopics, select existing resource links, reorder units and lock chapters in the course outline. Publish or schedule the course like a page. Public courses appear at `/courses`.

Resource permissions remain independent. Putting a free resource in a paid course does not make it private. Locking a chapter does not revoke separate access to its resources. Restrict individual resources in the existing material editor before selling access. A manual course grant unlocks included, unlocked restricted resources while the course and grant remain valid.

Under Manage Students, select a student and choose **Grant course or resource access**. Choose the item and an IST expiry. Edit or revoke the grant in the same screen. Revoking a manual grant does not cancel a separate valid purchase entitlement.

An INR price does not activate checkout. Existing Razorpay integration remains test-mode only. Production checkout, coupons, automatic per-enrolment validity periods and a complete commercial course-bundle workflow remain outstanding.

## Media library

Upload supported images or PDFs, search filenames, organise folders, rename, preview and select files. Newly uploaded files show recorded sizes; older files may show Size not recorded. Displayed totals are known recorded bytes, not necessarily the provider's total storage usage.

Replace an image by uploading a new file and selecting it in the draft. The old file remains available to history. Files referenced by current content or recoverable versions cannot be deleted. Unreferenced files can be soft-deleted and restored. This screen does not physically delete R2 objects.

Videos use approved YouTube privacy-enhanced or Vimeo embeds. Direct video and Office-document storage uploads are not added. Existing imports retain their original format support. Private files use short-lived, identity-bound tickets; an already-issued ticket may remain valid until its five-minute expiry.

## Editors and owner approval

Open **Manage Editors → Invite editor by email**, choose individual permissions and enable owner approval where appropriate. Invitations match the verified sign-in email and expire after seven days. Existing accounts can be changed directly through Permissions. The owner cannot be removed or replaced through this interface.

Invitations are saved in the database, but no email is sent. Send the academy sign-in link to the invited person yourself. No outgoing email service is configured automatically.

Editors without publishing permission, or requiring owner approval, can save and submit page/theme/course drafts. The owner reviews items marked Awaiting owner approval and publishes the approved revision. Original notes and mocks continue using the existing owner material-review screen rather than the new submission queue.

Permission checks run on the backend. Editors cannot change ownership, sensitive credentials, security settings, backups or student records. Existing evaluator accounts remain for written-answer review rather than being silently deleted.

## Students and exports

Search registered students and inspect their attempts, scores, saved-progress records, payment history and manual access grants. Export student records and examination results as CSV. Formula-like values are neutralised for spreadsheet safety.

Attempt, payment and progress views show the most recent 5,000 rows. Use full backups for older history. Guest attempts retain private session IDs; this update does not add guest-name collection, new ranking algorithms or complete course-progress percentages. Existing examination analytics remain accessible.

## Backup and recovery

Backup and Restore opens the existing full private ZIP export. New version-2 exports include CMS documents, revisions, permissions, invitations, media metadata, enrolments and live/scheduled publication pointers. Pause edits during export: the paginated browser export is not a transactionally consistent provider snapshot. The browser export has an attachment-size limit; larger sites should use provider-level database and object exports.

Use version history or the recycle bin for individual mistakes. Full recovery still needs an authorised hosting operator. The updated offline script supports original version-1 archives and new version-2 archives, creates a new private directory, verifies the manifest and database integrity, and reconstructs database rows and uploaded objects:

```sh
python3 scripts/restore.py /private/path/academy-backup.zip /private/path/new-recovery-directory
```

It never overwrites production. Verify identity mappings, row counts and representative files in staging before restoring the live host. Automated provider backups, one-click live database restoration and full website-package imports are not configured by this release.

## Verification boundaries and remaining requirements

The test suite covers CMS drafts, conflicts, publishing, restoration, scopes, approval, scheduled snapshots, existing-material publication, manual enrolments, media references, input validation, private themes, offline recovery and course locks/expiry. See the GitHub Actions results for the actual tested commit and pass/fail outcome. A written test is not evidence that it passed.

Browser tests use Chromium desktop and touch viewport emulation. They are not certification on physical iPhones, Android devices or iPad Safari. Production authentication, real student-data migration, provider recovery and payment/email flows require verification on the actual host.

This is a CMS expansion, not a declaration that every part of the sixteen-section request is complete. Remaining work includes advanced rich-text composition, true multiple-answer examinations, the remaining independent question-bank workflow, live payments/coupons/bundles, outgoing invitation email, additional media formats, guest-name/ranking/course-progress features, full dark-theme controls, animation/illustration authoring and one-click production recovery. Hosting deployment and a verified production backup are separate prerequisites.
