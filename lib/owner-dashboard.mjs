import { need } from './engine.mjs';
const DAY = 86400000, IST = 19800000;
export const PAGE_SIZE = 12;
export const FILTER_KEY = 'owner-dashboard:filters:v1';
export const isoDay = t => new Date(t + IST).toISOString().slice(0, 10);
export function dashboardFilters(value = {}, now = Date.now()) {
  need(value && typeof value === 'object' && !Array.isArray(value), 'Invalid dashboard filters', 400);
  const day = (v, fallback) => {
    const s = v === undefined || v === '' ? fallback : v;
    need(typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s), 'Use YYYY-MM-DD dates', 400);
    const n = Date.parse(s + 'T00:00:00+05:30');
    need(Number.isFinite(n) && isoDay(n) === s, 'Enter a real calendar date', 400);
    return [s, n];
  };
  const [from, start] = day(value.from, isoDay(now - 29 * DAY));
  const [to, endDay] = day(value.to, isoDay(now));
  need(endDay >= start && endDay - start <= 3660 * DAY, 'Choose an ordered date range of at most ten years', 400);
  const course = value.course ?? '', exam = value.exam ?? '', status = value.status ?? 'all', page = value.page ?? 1;
  need(typeof course === 'string' && course.length <= 100 && typeof exam === 'string' && exam.length <= 200, 'Invalid course or examination', 400);
  need(['all', 'enabled', 'suspended', 'paid', 'free'].includes(status), 'Invalid student status', 400);
  need(Number.isSafeInteger(page) && page >= 1 && page <= 100000, 'Invalid report page', 400);
  return { from, to, start, end: endDay + DAY, course, exam, status, page };
}
export function dashboardCsv(rows, columns) {
  const cell = value => { let s = String(value ?? ''); if (/^[\s]*[=+@-]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
  return [columns, ...rows.map(row => columns.map(c => row[c]))].map(row => row.map(cell).join(',')).join('\r\n');
}
export const OWNER_SECTIONS = [
  ['overview','Dashboard Overview',null,1,'Actual database statistics and filtered reports.'],
  ['courses','Manage Courses',null,2,'Course creation, pricing and locking require Phase 2 approval. No new course controls are enabled in Phase 1.'],
  ['categories','Manage Categories','/admin?tab=Site%20settings',2,'Existing examination and syllabus settings are available. Course categories are a Phase 2 dependency.'],
  ['notes','Manage Notes','/admin?tab=Materials&filter=note',3,'Open existing notes management. The advanced academic editor belongs to Phase 3.'],
  ['chapters','Manage Chapters and Topics',null,3,'The full Course / Unit / Chapter / Topic hierarchy belongs to Phase 3.'],
  ['questions','Manage Question Banks','/admin?tab=Question%20bank',6,'Use the existing question bank. Advanced examination features remain in Phase 6.'],
  ['mocks','Manage Mock Tests','/admin?tab=Materials&filter=mock',6,'Open existing mock tests without changing their scoring or access rules.'],
  ['pyqs','Manage Previous Year Questions','/admin?tab=Materials&filter=pyq',6,'Open existing previous-year materials. Existing student quiz links are preserved.'],
  ['students','Manage Students','/admin?tab=Accounts',4,'Existing account and suspension controls. Expanded student management is Phase 4.'],
  ['editors','Manage Editors','/admin?tab=Accounts',4,'Existing staff-role controls. New invitations and granular assignments await Phase 4.'],
  ['enrolments','Manage Enrolments',null,2,'Read existing enrolment counts where that schema is present. New access grants and locking require Phase 2.'],
  ['transactions','Manage Payments',null,5,'Read existing transaction records. This release does not activate live payments.'],
  ['subscriptions','Manage Subscriptions',null,5,'Subscriptions require the approved payment phase and a configured provider.'],
  ['coupons','Manage Coupons',null,5,'Coupon creation and validation belong to Phase 5.'],
  ['media','Manage PDFs and Media','/admin?tab=Upload%20notes',9,'Existing note/PDF upload tools. A complete media library belongs to Phase 9.'],
  ['videos','Manage Video Lectures',null,9,'Lecture management and protected video access belong to Phase 9.'],
  ['classes','Manage Live Classes',null,9,'Live-class scheduling and integrations belong to Phase 9.'],
  ['notifications','Manage Notifications','/admin?tab=Site%20settings',10,'Existing website announcement text is editable. Targeted delivery belongs to Phase 10.'],
  ['homepage','Manage Homepage','/admin?tab=Site%20settings',3,'Existing homepage text and section settings. The no-code builder is a Phase 3 dependency.'],
  ['appearance','Website Appearance','/admin?tab=Site%20settings',3,'Existing branding settings are retained. Advanced theme editing awaits Phase 3.'],
  ['settings','Website Settings','/admin?tab=Site%20settings',1,'Existing settings save immediately. No settings are changed merely by viewing this dashboard.'],
  ['analytics','Analytics and Reports','/admin?tab=Analytics',6,'This dashboard has owner reports; existing examination analytics remain available.'],
  ['activity','Activity Logs',null,1,'Read date-filtered administrative activity from the existing audit table.'],
  ['backup','Backup and Restoration','/admin?tab=Backups',12,'Existing private backup export. Full live restoration and automation await Phase 12.'],
  ['support','Student Support','/admin?tab=Inbox',11,'Existing contact/correction inbox with resolved status. Full ticket workflow is Phase 11.'],
];

/** Read-only statistics. Identity comes from the existing trusted hosting gateway. */
export async function ownerDashboard({ me, all, get, now = Date.now() }, input = {}) {
  need(me?.role === 'owner' && me.active === 1, 'Owner access required', 403);
  const f = dashboardFilters(input, now);
  const tables = new Set((await all("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('cms_documents','cms_enrolments')")).map(r => r.name));
  const hasCourses = tables.has('cms_documents'), hasEnrolments = tables.has('cms_enrolments');
  const courseSql = hasCourses ? `SELECT id,title,archived,CASE WHEN json_valid(COALESCE(published,draft)) THEN COALESCE(published,draft) ELSE '{}' END AS data FROM cms_documents WHERE kind='course'` : `SELECT '' id,'' title,0 archived,'{}' data WHERE 0`;
  const enrolSql = hasEnrolments ? 'SELECT uid,product,expires,revoked FROM cms_enrolments' : "SELECT '' uid,'' product,0 expires,0 revoked WHERE 0";
  if (f.course) need(hasCourses && await get("SELECT id FROM cms_documents WHERE kind='course' AND id=? AND archived=0", f.course), 'Course is not available in this database', 400);
  // Explicit materialization prevents repeated CTE expansion on SQLite 3.54+.
  // These are statement-local results, not persistent tables or a migration.
  const sql = `WITH p AS MATERIALIZED (SELECT ? AS start,? AS finish,? AS course,? AS exam,? AS status,? AS now),
    catalog AS MATERIALIZED (SELECT r.id,r.kind,r.state,CASE WHEN json_valid(v.data) THEN v.data ELSE '{}' END AS data FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current),
    courses AS MATERIALIZED (${courseSql}), enrolments AS MATERIALIZED (${enrolSql}),
    links AS MATERIALIZED (SELECT DISTINCT c.id AS course_id,x.value AS resource_id FROM courses c,json_each(c.data,'$.value.units') u,json_each(u.value,'$.chapters') ch,json_each(ch.value,'$.resources') x WHERE x.type='text'),
    scoped_resources AS MATERIALIZED (SELECT c.* FROM catalog c,p WHERE (p.course='' OR c.id IN(SELECT resource_id FROM links WHERE course_id=p.course)) AND (p.exam='' OR EXISTS(SELECT 1 FROM json_each(c.data,'$.papers') e WHERE e.value=p.exam))),
    scoped_courses AS MATERIALIZED (SELECT c.* FROM courses c,p WHERE c.archived=0 AND (p.course='' OR c.id=p.course) AND (p.exam='' OR EXISTS(SELECT 1 FROM links l JOIN scoped_resources r ON r.id=l.resource_id WHERE l.course_id=c.id))),
    products AS MATERIALIZED (SELECT id FROM scoped_resources UNION SELECT json_extract(data,'$.bundle') FROM scoped_resources WHERE json_type(data,'$.bundle')='text' UNION SELECT id FROM scoped_courses),
    activity AS MATERIALIZED (
      SELECT id,uid,resource,started AS at,'Mock started' AS action FROM attempts
      UNION ALL SELECT id,uid,resource,finished,'Mock submitted' FROM attempts WHERE finished IS NOT NULL
      UNION ALL SELECT id,uid,resource,modified,'Written answer updated' FROM submissions
      UNION ALL SELECT CAST(id AS TEXT),uid,target,created,'Material opened' FROM events WHERE action='read'
    ),
    paid_users AS MATERIALIZED (SELECT DISTINCT uid FROM orders WHERE state IN('paid','refund requested') AND payment IS NOT NULL AND amount>0),
    students AS MATERIALIZED (SELECT s.* FROM people s,p WHERE s.role='student' AND
      (p.status='all' OR p.status='enabled' AND s.active=1 OR p.status='suspended' AND s.active=0 OR p.status='paid' AND s.id IN(SELECT uid FROM paid_users) OR p.status='free' AND s.id NOT IN(SELECT uid FROM paid_users)) AND
      (p.course='' AND p.exam='' OR EXISTS(SELECT 1 FROM activity a WHERE a.uid=s.id AND a.resource IN(SELECT id FROM scoped_resources)) OR EXISTS(SELECT 1 FROM orders o WHERE o.uid=s.id AND o.product IN(SELECT id FROM products)) OR EXISTS(SELECT 1 FROM enrolments e WHERE e.uid=s.id AND e.product IN(SELECT id FROM products)))),
    scoped_attempts AS MATERIALIZED (SELECT a.* FROM attempts a,p WHERE a.started>=p.start AND a.started<p.finish AND (p.course='' AND p.exam='' OR a.resource IN(SELECT id FROM scoped_resources)) AND (a.uid IN(SELECT id FROM students) OR p.status='all' AND a.uid LIKE 'g:%')),
    scoped_activity AS MATERIALIZED (SELECT a.*,s.name FROM activity a JOIN students s ON s.id=a.uid,p WHERE a.at>=p.start AND a.at<p.finish AND (p.course='' AND p.exam='' OR a.resource IN(SELECT id FROM scoped_resources))),
    scoped_orders AS MATERIALIZED (SELECT o.* FROM orders o,p WHERE (p.course='' AND p.exam='' OR o.product IN(SELECT id FROM products)) AND (p.status='all' OR o.uid IN(SELECT id FROM students))),
    period_orders AS MATERIALIZED (SELECT o.* FROM scoped_orders o,p WHERE o.created>=p.start AND o.created<p.finish)
  `;
  const args = [f.start, f.end, f.course, f.exam, f.status, now];
  const one = (q, ...v) => get(sql + q, ...args, ...v), rows = (q, ...v) => all(sql + q, ...args, ...v);
  const summary = await one(`SELECT
    (SELECT count(*) FROM students) AS students,
    (SELECT count(*) FROM students WHERE active=1) AS enabledStudents,
    (SELECT count(DISTINCT uid) FROM scoped_activity) AS activeStudents,
    (SELECT count(*) FROM students,p WHERE joined>=p.start AND joined<p.finish) AS newStudents,
    (SELECT count(*) FROM students WHERE id IN(SELECT uid FROM paid_users)) AS paidStudents,
    (SELECT count(*) FROM students WHERE id NOT IN(SELECT uid FROM paid_users)) AS freeStudents,
    (SELECT count(*) FROM scoped_attempts) AS attempts,
    (SELECT count(*) FROM scoped_attempts WHERE finished IS NOT NULL) AS submitted,
    (SELECT count(*) FROM scoped_attempts WHERE uid LIKE 'g:%') AS guestAttempts,
    (SELECT count(*) FROM scoped_courses) AS courses,
    (SELECT count(*) FROM period_orders) AS transactions,
    (SELECT COALESCE(sum(amount),0) FROM period_orders WHERE state IN('paid','refund requested') AND payment IS NOT NULL AND amount>0) AS recordedPaidPaise,
    (SELECT COALESCE(sum(amount),0) FROM scoped_orders WHERE state IN('paid','refund requested') AND payment IS NOT NULL AND amount>0) AS recordedLifetimePaise,
    (SELECT COALESCE(sum(amount),0) FROM period_orders WHERE state='refunded') AS refundedPaise,
    (SELECT count(*) FROM enrolments e JOIN students s ON s.id=e.uid,p WHERE e.revoked=0 AND e.expires>p.now AND (p.course='' AND p.exam='' OR e.product IN(SELECT id FROM products))) AS activeGrants`);
  if (!hasCourses) summary.courses = null;
  if (!hasEnrolments) summary.activeGrants = null;
  const offset = (f.page - 1) * PAGE_SIZE;
  const transactions = await rows(`SELECT o.id,o.uid,COALESCE(s.name,'Unknown / archived account') AS student,o.product,COALESCE(c.title,json_extract(r.data,'$.title'),o.product) AS title,o.amount,o.state,o.created FROM period_orders o LEFT JOIN people s ON s.id=o.uid LEFT JOIN courses c ON c.id=o.product LEFT JOIN catalog r ON r.id=o.product ORDER BY o.created DESC,o.id DESC LIMIT ? OFFSET ?`, PAGE_SIZE, offset);
  const monthly = await rows(`SELECT strftime('%Y-%m',(created+19800000)/1000,'unixepoch') AS month,count(*) AS transactions,COALESCE(sum(CASE WHEN state IN('paid','refund requested') AND payment IS NOT NULL AND amount>0 THEN amount ELSE 0 END),0) AS recordedPaidPaise FROM period_orders GROUP BY month ORDER BY month DESC LIMIT 120`);
  const courseReports = hasCourses ? await rows(`SELECT c.id,c.title,
    (SELECT count(DISTINCT e.uid) FROM enrolments e JOIN students s ON s.id=e.uid,p WHERE e.product=c.id AND e.revoked=0 AND e.expires>p.now) AS activeStudents,
    (SELECT count(*) FROM scoped_attempts a WHERE a.resource IN(SELECT resource_id FROM links WHERE course_id=c.id)) AS attempts,
    (SELECT COALESCE(sum(o.amount),0) FROM period_orders o WHERE o.product=c.id AND o.state IN('paid','refund requested') AND o.payment IS NOT NULL AND o.amount>0) AS recordedPaidPaise
    FROM scoped_courses c ORDER BY activeStudents DESC,attempts DESC,c.title,c.id LIMIT 50`) : [];
  const recentStudents = await rows(`SELECT a.id,a.uid,a.name,a.resource,a.at,a.action,COALESCE(json_extract(c.data,'$.title'),a.resource) AS title FROM scoped_activity a LEFT JOIN catalog c ON c.id=a.resource ORDER BY a.at DESC,a.id DESC LIMIT 12`);
  const auditFilter = ` FROM events e LEFT JOIN people s ON s.id=e.uid WHERE e.created>=? AND e.created<? AND (s.role IN('owner','editor','evaluator') OR e.uid='system')`;
  const auditTotal = (await get('SELECT count(*) AS n'+auditFilter, f.start, f.end)).n;
  const audit = await all("SELECT e.id,COALESCE(s.name,'System') AS actor,COALESCE(s.role,'system') AS role,e.action,substr(e.target,1,300) AS target,e.created"+auditFilter+' ORDER BY e.created DESC,e.id DESC LIMIT ? OFFSET ?', f.start, f.end, PAGE_SIZE, offset);
  const exams = await all("SELECT DISTINCT x.value AS name FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current,json_each(CASE WHEN json_valid(v.data) THEN v.data ELSE '{}' END,'$.papers') x WHERE x.type='text' ORDER BY name LIMIT 501");
  const courses = hasCourses ? await all("SELECT id,title FROM cms_documents WHERE kind='course' AND archived=0 ORDER BY title,id LIMIT 501") : [];
  return { generatedAt:now,filters:{from:f.from,to:f.to,course:f.course,exam:f.exam,status:f.status,page:f.page}, summary,
    transactions, monthly, courseReports, recentStudents, audit, auditTotal, pageSize:PAGE_SIZE,
    options:{exams:exams.slice(0,500),courses:courses.slice(0,500)},
    availability:{courses:hasCourses,enrolments:hasEnrolments,liveRevenue:false},
    warnings:[
      'Payment records are test/legacy records. No live revenue total can be certified from the existing schema; live payments remain a Phase 5 dependency.',
      'Dates use IST. Registration counts use joined dates; attempts use start dates; transaction months use order creation, not a verified payment-settlement timestamp.',
      'Student totals exclude staff and guests. Active means a recorded read, mock or written-answer event in the selected period, not a login. Guest attempts are counted separately.',
      'Course/examination filters select linked resources and associated students. Paid/free status means a recorded non-refunded paid order, not a live-payment certification.',
      'Audit logs use only the date filter. Course revenue includes direct course-product orders only; shared resource and bundle orders are not attributed arbitrarily.',
      ...(!hasCourses?['Course storage is not present. Course totals are unavailable, not zero. Phase 2 has not begun.']:[]),
      ...(!hasEnrolments?['Enrolment storage is not present. Active grant counts are unavailable.']:[]),
      ...(courses.length>500 || exams.length>500?['Only the first 500 filter options are listed.']:[]),
      'Reports are live read queries, not an accounting snapshot. Course lists show up to 50 rows; recent learning activity shows 12 rows.'
    ] };
}
