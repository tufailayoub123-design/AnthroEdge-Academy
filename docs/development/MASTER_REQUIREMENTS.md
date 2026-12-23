# AnthroEdge Academy: original master development requirements

Source: owner-supplied `Pasted text.txt`, 23 December 2026. Formatting is normalised below; requested scope is preserved. The separately typed mandatory approval protocol takes precedence over this document's original instructions to proceed automatically or start course locking alongside Phase 1. See OWNER_APPROVAL_PROTOCOL.md.

## Assignment and objective
Act as a senior full-stack developer, software architect, database engineer, cybersecurity specialist, UI/UX designer and professional LMS developer. Upgrade the EXISTING AnthroEdge Academy website into a fully functional, secure, scalable commercial educational platform for UGC NET/JRF Anthropology, UPSC Anthropology and State Eligibility Test aspirants.

The owner must manage the entire website independently through an Owner Dashboard without ChatGPT, GitHub, a developer or manual source-code modifications for routine administrative tasks.

## 1. Mandatory development instructions
- Work exclusively on the existing website. Inspect source, database, architecture, integrations and deployed website before changes. Do not recreate it from scratch.
- Preserve notes, mocks, PYQs, question banks, files, student records, branding, images and working functionality. Improve existing features instead of duplicating them.
- Create a recoverable backup or Git checkpoint before substantial changes. Inspect and resolve GitHub Actions, dependency, compilation, deployment and build errors. Reuse the existing technology stack where practical.
- Implement real persistent backend functionality, not dummy buttons, static dashboards or simulated data. Complete phases sequentially. Do not stop at an audit, plan or design preview. Do not request repeated Proceed messages for routine tasks.
- Identify credentials, external permissions and genuine owner decisions clearly; complete other unblocked tasks. Maintain a persistent development checklist for session recovery.

# PHASE 1: COMPLETE OWNER DASHBOARD

## 2. Owner/Super Admin dashboard
Create a professional, secure, responsive dashboard accessible exclusively to the authorised owner.

Administrative sections: Dashboard Overview; Manage Courses; Manage Categories; Manage Notes; Manage Chapters and Topics; Manage Question Banks; Manage Mock Tests; Manage Previous Year Questions; Manage Students; Manage Editors; Manage Enrolments; Manage Payments; Manage Subscriptions; Manage Coupons; Manage PDFs and Media; Manage Video Lectures; Manage Live Classes; Manage Notifications; Manage Homepage; Website Appearance; Website Settings; Analytics and Reports; Activity Logs; Backup and Restoration; Student Support.

Actual database statistics: total registered students; active students; new registrations; paid students; free students; total revenue; monthly revenue; course-wise revenue; total courses; mock test attempts; most popular courses; recent transactions; recent student activity; recent administrative activity.

Filters: date, course, examination category and student status.

# PHASE 2: COURSE MANAGEMENT AND ACCESS CONTROL

## 3. Complete course management
Create, edit, duplicate, reorder, archive, publish, unpublish and delete courses in the Owner Dashboard.

Editable course settings: name; description; thumbnail; category; instructor name; duration; original price; discounted price; validity; syllabus; learning outcomes; publication date; expiry date; visibility; featured status; access type.

Access types: free for everyone; free for registered students; paid; private; invite-only; locked; coming soon; hidden.

## 4. Advanced locking/unlocking
Independently lock/unlock entire courses, units, chapters, topics, notes, PDFs, video lectures, question banks, mocks, previous-year papers, revision resources and downloads. Include bulk locking/unlocking.

Unlock for individual students or selected groups; temporary and lifetime access; free chapter previews; scheduled unlocking; progressive drip content; expiry restrictions; preview as a student. Display professional lock icons, purchase buttons, access expiry dates and free-preview labels.

Enforce restrictions at backend/database level; direct URLs, API requests and browser inspection must not bypass access.

## 5. Pricing and validity
Editable without source changes: original price, selling price, discount percentage, promotional/early-bird prices, limited-time offers, free enrolment, bundles, test-series packages, monthly/annual subscriptions, lifetime access and custom validity.

Let the owner choose whether price/validity changes affect existing enrolled students or new purchases only.

# PHASE 3: COMPLETE WEBSITE EDITOR

## 6. No-code website management
From the dashboard edit homepage layout, navigation, logo, website name, tagline, hero, banners, images, course cards, colours, fonts/sizes, buttons, icons, backgrounds, footer, About, contact information, social links, testimonials, FAQs, announcements and legal pages.

Add/remove/hide/duplicate/reorder sections. Provide practical drag-and-drop, desktop/tablet/mobile preview, drafts, saving, publishing, undo/redo, autosave, history and restoration. Preserve approved AnthroEdge branding/design unless the owner explicitly changes it.

## 7. Academic content editor
Professional rich text supporting headings/subheadings, paragraphs, bold/italic/underline, tables, images/captions, diagrams, mathematical symbols, scientific notation, lists, hyperlinks, videos, PDF attachments, highlighted information boxes, important exam points, scholar/book references, interactive questions and book-style formatting.

Hierarchy: Examination -> Subject -> Course -> Unit -> Chapter -> Topic -> Subtopic. Include automatic table of contents, drafts, preview, publishing and revision history.

# PHASE 4: USER MANAGEMENT AND SECURITY

## 8. Roles and permissions
Roles: Owner/Super Admin, Administrator, Editor, Instructor, Student and Guest. Owner retains exclusive ultimate control.

Manage Editors: email invitations, individual permissions, specific course/subject assignments, financial/student/publishing restrictions, activation/suspension/removal, editor activity logs, approval/rejection of submitted content and restoration of previous versions.

Editors cannot change ownership, view secret credentials, modify critical security settings or appoint an owner. Enforce permissions at frontend, backend and database levels.

## 9. Student registration/authentication
Suitable options: email/password, Google login, mobile OTP and guest access with mandatory name. Preserve existing free guest access for designated free mocks/materials. Require secure registered accounts for paid courses and permanent purchases.

Include forgot password/recovery, email verification, profile management, sessions, secure logout, optional device limits and administrator two-factor authentication.

## 10. Student management
View all registered students; search/filter; individual profiles; purchases; mock attempts; marks/performance; enrolment history; manual enrolment; free access; validity extensions; account suspension/reactivation; access revocation; batches; authorised report exports; corrections to student details. Protect personal information and prevent unauthorised access.

# PHASE 5: PAYMENT AND MONETISATION SYSTEM

## 11. Payment gateway
Use an Indian-compatible gateway, preferably Razorpay or another compatible provider. Support available UPI, debit/credit cards, net banking and supported wallets.

Secure checkout; payment verification; signed webhooks; automatic enrolment after verified payment; transaction history; receipts; invoices; failed payments; duplicate prevention; refunds; reconciliation; revenue reporting.

Never unlock solely on frontend payment-success messages. Use sandbox/test mode until the full flow is verified. Never invent credentials or expose private keys.

## 12. Coupons/offers
Configure code, percentage/fixed discount, maximum discount, minimum spend, expiry, total/per-user usage limits, course-specific, new-student and student-group coupons, festival offers and free-access coupons. Show usage statistics and activation/deactivation controls.

# PHASE 6: ADVANCED EXAMINATION MANAGEMENT

## 13. Mock tests
Create/edit/duplicate/delete/archive mocks; import CSV/Excel; export question banks; categorise by unit/chapter/topic and difficulty; total questions/marks; marking schemes and negative marking; duration; attempt limits; locks; free/paid access; live exam scheduling; start/end; immediate/submission/scheduled feedback and results; randomise questions/options; navigation controls; timed auto-submission; response autosave; refresh recovery; permitted reattempts; preview before publication.

Question formats: single correct, multiple correct, statements, assertion/reason, match the following, chronological arrangement, comprehension/passage and images. Randomisation must preserve answer mappings and question-format integrity.

## 14. Examination analytics
Owner reports: student name/ID; exam name/date; total and obtained marks; correct/incorrect/unattempted counts; accuracy; time; unit/topic/difficulty performance; attempt history; average/highest score; rank; percentile. CSV/Excel results and configurable privacy-protecting leaderboards.

# PHASE 7: STUDENT LEARNING DASHBOARD

## 15. Personalised student dashboard
My Courses; Continue Learning; My Mock Tests; Upcoming Live Tests; My Results; My Performance; My Purchases; Saved Questions; Bookmarked Notes; Incorrect Questions; Revision Centre; Study Planner; Learning Progress; Course Expiry Dates; Notifications; Certificates; Student Support.

Automatically track course/unit/chapter/topic progress. Show completion percentages, performance trends and personalised revision recommendations. Persist registered-student progress across devices.

# PHASE 8: ANTHROEDGE EXCLUSIVE LEARNING FEATURES

## 16. Specialised preparation tools
**PYQ Frequency Analyser:** use actual available questions to analyse frequently asked units, topics, anthropologists, books, theories, archaeological sites and scientific concepts, showing exam years and frequencies.

**JRF Readiness Score:** transparent indicator from mock scores, accuracy, syllabus completion, consistency, time management and unit performance. Label as an estimated preparation indicator, not a guarantee of JRF qualification.

**Weak Topic Detector:** use actual performance to identify weak areas and recommend relevant notes/questions/mocks.

**Smart Revision:** personalised incorrect questions, bookmarks, frequently forgotten concepts, spaced repetition and previous performance.

**Anthropology Knowledge Centre:** anthropologists/contributions; books/authors; theories; archaeological sites; fossils; human evolution; primatology; genetics; Indian tribes; committees/commissions; chronological sequences.

**Interactive resources:** archaeological and human-evolution timelines; primate classification charts; flashcards; daily questions/challenges; exam-specific study planners; interactive diagrams.

**Exam hub:** UGC NET, UPSC, WBSET, JKSET and Kerala SET Anthropology. Preserve uploaded material and existing question banks.

# PHASE 9: MEDIA, PDF AND VIDEO MANAGEMENT

## 17. Media library
Upload PDFs, images and educational documents; upload/embed video; folders; rename/replace/search; course assignment; enrolled-student restrictions; download controls; previews; archive unused files.

Protect premium files. Reasonable safeguards include personalised PDF watermarking, authenticated access and expiring signed URLs where supported. Never claim complete prevention of screenshots, screen recording or piracy.

## 18. Classes
Recorded lectures; live scheduling; titles/descriptions; meeting links; durations; upcoming notifications; attendance where technically supported; recordings; course-specific lecture access.

# PHASE 10: COMMUNICATION AND MARKETING

## 19. Notifications
Create/publish announcements, homepage notices, upcoming mock alerts, launches, exam updates, offers, course-expiry reminders, new-content notifications and maintenance notices. Support in-app/email; optional WhatsApp/SMS/push when services and credentials exist. Target courses, batches or student groups.

## 20. Marketing, growth and SEO
Featured courses, banners, testimonials, reviews, referrals, discount campaigns, free demos, landing pages, course-sharing links, social sharing and campaign reporting.

SEO: page titles; descriptions; search-friendly URLs; canonical URLs; Open Graph; XML sitemap; robots.txt; appropriate structured data; Search Console and analytics integration settings. Do not publicly index private student pages or administrative dashboards.

# PHASE 11: BUSINESS MANAGEMENT AND LEGAL PAGES

## 21. Business administration
Sales/revenue reports; transactions; course-wise earnings; discounts; refunds; invoices; subscriptions; student enrolments; monthly performance; CSV/Excel exports.

## 22. Legal/support
Editable Privacy Policy, Terms, Refund/Cancellation, Contact, About, FAQs, Student Support and Content Copyright Policy. Support tickets with open/pending/resolved status. Draft legal templates require owner review before publication. No invented company details or unsupported legal claims.

# PHASE 12: SECURITY, PERFORMANCE AND RELIABILITY

## 23. Security
Secure authentication; server authorisation; database access policies; protected admin routes; password handling; rate limits; validation; SQL-injection/XSS protection; appropriate CSRF controls; secure uploads; verified payments; credential protection; sessions; administrative logs; owner protection; backups/recovery.

Do not expose secrets, private keys, passwords or student data in public repositories, frontend bundles or logs.

## 24. Backup/restoration
Database, content and configuration backups; manual backups; supported automation; content history; version restoration; soft deletion; trash/recovery; deployment rollback instructions. Confirm irreversible deletion/restoration that could overwrite current student records.

## 25. Performance/scalability
Optimise for phones, tablets, laptops, desktops, slow connections, large question banks/PDFs, concurrent learners and simultaneous mocks. Appropriate caching, indexes, image optimisation, pagination, lazy loading and efficient APIs. No traffic-volume claims without load-test evidence.

# PHASE 13: TESTING, DEPLOYMENT AND FINAL HANDOVER

## 26. Functional testing
Verify real functionality before completion: owner/editor/student login, guest access, course creation/editing/locking/unlocking, prices, previews, manual enrolment, payment verification and automatic enrolment, coupons, expiry, notes publishing, PDF protection, mock creation/timer/autosave/auto-submit/results, progress, permissions, unauthorised attempts, mobile layouts, content integrity, GitHub build and deployment. Fix defects where possible rather than merely listing them.

## 27. GitHub/deployment
Resolve build failures and dependency incompatibilities; correct deployment configuration; safe migrations; proper .gitignore and complete secret-free .env.example; secure variables; meaningful commits; preserved history; README; verified production build and deployed functionality where access exists.

Do not change repository visibility, delete production data, transfer ownership, enable live payments or incur external charges without explicit authorisation.

## 28. Owner handover
Beginner Owner Manual: login; course creation; locks/unlocks; prices; discounts; manual enrolment; notes/PDF uploads; appearance; mock creation; live scheduling; student names/marks; editor invitations/permissions; revenue; announcements; backup/restore; independent maintenance/updates.

# Original execution/reporting requirements
Inspect, identify missing work, implement, integrate frontend/backend/database, test, fix errors, update a persistent checklist, and proceed to the next unblocked phase. **The newer owner approval protocol overrides automatic progression: STOP and wait for explicit approval before any next phase.**

DEVELOPMENT_PROGRESS.md must record completed/partial/pending features, preserved features, changed files, database changes, tests/results, Git refs, dependencies, issues, owner actions and exact next task. Feature statuses: Implemented and verified; Implemented but awaiting verification; In progress; Pending; Blocked by external requirements. A button alone never means completion.

When execution stops, preserve completed work and progress with an exact continuation instruction. Do not unnecessarily redesign working features.

# Final objective
A secure, professional, independently manageable and commercially viable platform comparable in administrative functionality to Physics Wallah, Testbook and Unacademy, retaining AnthroEdge's anthropology identity. Owner management of courses, prices, students, editors, notes, exams, payments and appearance must not require routine source-code work.

The original attachment requested inspecting the existing website, a recoverable checkpoint, fixing builds, implementing dashboard and course locks, and continuing through phases. **The subsequent explicit approval protocol controls: implement Phase 1 only; course locking is Phase 2 and cannot begin without approval.** Perform actual work wherever authorised tools/access permit rather than only explaining implementation.
