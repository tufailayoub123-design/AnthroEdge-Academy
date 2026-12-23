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

/** Read-only reports with shallow, bound queries; no temporary or persistent writes. */
export async function ownerDashboard({ me, all, get, now = Date.now() }, input = {}) {
  need(me?.role === 'owner' && me.active === 1, 'Owner access required', 403);
  const f = dashboardFilters(input, now);
  const tables = new Set((await all("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('cms_documents','cms_enrolments')")).map(r => r.name));
  const hasCourses = tables.has('cms_documents'), hasEnrolments = tables.has('cms_enrolments');
  // Fragment text contains application constants only. Every owner-supplied value is bound.
  const part = (text, ...args) => ({text,args});
  const and = (...parts) => ({text:parts.map(p=>'('+p.text+')').join(' AND '),args:parts.flatMap(p=>p.args)});
  const inSet = (column, ids) => ids === null ? part('1') : part(column+' IN (SELECT value FROM json_each(?))',JSON.stringify(ids));
  const validData = column => "CASE WHEN json_valid("+column+") THEN "+column+" ELSE '{}' END";
  const courseData = "CASE WHEN json_valid(COALESCE(c.published,c.draft)) THEN COALESCE(c.published,c.draft) ELSE '{}' END";
  const courseLinks = `SELECT DISTINCT x.value AS resource FROM json_each(${courseData},'$.value.units') u,json_each(u.value,'$.chapters') ch,json_each(ch.value,'$.resources') x WHERE x.type='text'`;
  const limitedIds = rows => {
    need(rows.length<=10000,'This filtered report covers more than 10,000 records. Choose a narrower course or examination; no partial total has been returned.',400);
    return rows;
  };
  let resourceIds=null,productIds=null;
  if (f.course || f.exam) {
    let courseResourceIds=null;
    if(f.course){
      need(hasCourses && await get("SELECT id FROM cms_documents WHERE kind='course' AND id=? AND archived=0",f.course),'Course is not available in this database',400);
      courseResourceIds=limitedIds(await all(`SELECT DISTINCT x.value AS id FROM cms_documents c,json_each(${courseData},'$.value.units') u,json_each(u.value,'$.chapters') ch,json_each(ch.value,'$.resources') x WHERE c.id=? AND x.type='text' LIMIT 10001`,f.course)).map(r=>r.id);
    }
    const scope=and(inSet('r.id',courseResourceIds),f.exam?part(`EXISTS(SELECT 1 FROM json_each(${validData('v.data')},'$.papers') p WHERE p.value=?)`,f.exam):part('1'));
    const resources=limitedIds(await all(`SELECT r.id,json_extract(${validData('v.data')},'$.bundle') AS bundle FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current WHERE ${scope.text} LIMIT 10001`,...scope.args));
    resourceIds=resources.map(r=>r.id);
    let courseIds=[];
    if(hasCourses){
      const filter=and(part("c.kind='course' AND c.archived=0"),f.course?part('c.id=?',f.course):part('1'),f.exam?part(`EXISTS(SELECT 1 FROM (${courseLinks}) l WHERE l.resource IN(SELECT value FROM json_each(?)))`,JSON.stringify(resourceIds)):part('1'));
      courseIds=limitedIds(await all(`SELECT c.id FROM cms_documents c WHERE ${filter.text} LIMIT 10001`,...filter.args)).map(r=>r.id);
    }
    productIds=[...new Set([...resourceIds,...resources.map(r=>r.bundle).filter(x=>typeof x==='string' && x),...courseIds])];
  }
  const purchased = "EXISTS(SELECT 1 FROM orders paid WHERE paid.uid=s.id AND paid.state IN('paid','refund requested') AND paid.payment IS NOT NULL AND paid.amount>0)";
  const status=f.status==='enabled'?part('s.active=1'):f.status==='suspended'?part('s.active=0'):f.status==='paid'?part(purchased):f.status==='free'?part('NOT '+purchased):part('1');
  let associated=part('1');
  if(resourceIds!==null){
    const branches=[
      ['attempts','resource',''],['submissions','resource',''],['events','target'," AND a.action='read'"],['orders','product',''],
      ...(hasEnrolments?[['cms_enrolments','product','']]:[])
    ].map(([table,column,extra])=>{
      const scope=inSet('a.'+column,column==='product'?productIds:resourceIds);
      return part(`EXISTS(SELECT 1 FROM ${table} a WHERE a.uid=s.id${extra} AND ${scope.text})`,...scope.args);
    });
    associated={text:branches.map(b=>b.text).join(' OR '),args:branches.flatMap(b=>b.args)};
  }
  const studentWhere=and(part("s.role='student'"),status,associated);
  // One simple reusable cohort, rather than a deeply nested chain of expanded CTEs.
  const cohort=`WITH cohort AS MATERIALIZED (SELECT s.id FROM people s WHERE ${studentWhere.text}) `;
  const one=(q,...args)=>get(cohort+q,...studentWhere.args,...args);
  const rows=(q,...args)=>all(cohort+q,...studentWhere.args,...args);
  const attemptWhere=and(part('a.started>=? AND a.started<?',f.start,f.end),inSet('a.resource',resourceIds),part(f.status==='all'?"(a.uid IN(SELECT id FROM cohort) OR a.uid LIKE 'g:%')":'a.uid IN(SELECT id FROM cohort)'));
  const orderWhere=and(inSet('o.product',productIds),f.status==='all'?part('1'):part('o.uid IN(SELECT id FROM cohort)'));
  const periodOrders=and(orderWhere,part('o.created>=? AND o.created<?',f.start,f.end));
  const courseWhere=and(part("c.kind='course' AND c.archived=0"),f.course?part('c.id=?',f.course):part('1'),f.exam?part(`EXISTS(SELECT 1 FROM (${courseLinks}) l WHERE l.resource IN(SELECT value FROM json_each(?)))`,JSON.stringify(resourceIds)):part('1'));
  const activity=`SELECT id,uid,resource,started AS at,'Mock started' AS action FROM attempts UNION ALL SELECT id,uid,resource,finished,'Mock submitted' FROM attempts WHERE finished IS NOT NULL UNION ALL SELECT id,uid,resource,modified,'Written answer updated' FROM submissions UNION ALL SELECT CAST(id AS TEXT),uid,target,created,'Material opened' FROM events WHERE action='read'`;
  const activityWhere=and(part('a.uid IN(SELECT id FROM cohort)'),part('a.at>=? AND a.at<?',f.start,f.end),inSet('a.resource',resourceIds));
  const summary=await one(`SELECT count(*) AS students,COALESCE(sum(s.active=1),0) AS enabledStudents,COALESCE(sum(s.joined>=? AND s.joined<?),0) AS newStudents,COALESCE(sum(${purchased}),0) AS paidStudents FROM people s JOIN cohort k ON k.id=s.id`,f.start,f.end);
  summary.freeStudents=summary.students-summary.paidStudents;
  summary.activeStudents=(await one(`SELECT count(DISTINCT a.uid) AS n FROM (${activity}) a WHERE ${activityWhere.text}`,...activityWhere.args)).n;
  Object.assign(summary,await one(`SELECT count(*) AS attempts,COALESCE(sum(a.finished IS NOT NULL),0) AS submitted,COALESCE(sum(a.uid LIKE 'g:%'),0) AS guestAttempts FROM attempts a WHERE ${attemptWhere.text}`,...attemptWhere.args));
  Object.assign(summary,await one(`SELECT count(CASE WHEN o.created>=? AND o.created<? THEN 1 END) AS transactions,COALESCE(sum(CASE WHEN o.created>=? AND o.created<? AND o.state IN('paid','refund requested') AND o.payment IS NOT NULL AND o.amount>0 THEN o.amount ELSE 0 END),0) AS recordedPaidPaise,COALESCE(sum(CASE WHEN o.state IN('paid','refund requested') AND o.payment IS NOT NULL AND o.amount>0 THEN o.amount ELSE 0 END),0) AS recordedLifetimePaise,COALESCE(sum(CASE WHEN o.created>=? AND o.created<? AND o.state='refunded' THEN o.amount ELSE 0 END),0) AS refundedPaise FROM orders o WHERE ${orderWhere.text}`,f.start,f.end,f.start,f.end,f.start,f.end,...orderWhere.args));
  summary.courses=hasCourses?(await get(`SELECT count(*) AS n FROM cms_documents c WHERE ${courseWhere.text}`,...courseWhere.args)).n:null;
  const grantScope=inSet('e.product',productIds);
  summary.activeGrants=hasEnrolments?(await one(`SELECT count(*) AS n FROM cms_enrolments e WHERE e.uid IN(SELECT id FROM cohort) AND e.revoked=0 AND e.expires>? AND ${grantScope.text}`,now,...grantScope.args)).n:null;
  const offset=(f.page-1)*PAGE_SIZE;
  const courseTitle=hasCourses?'c.title,':'',courseJoin=hasCourses?"LEFT JOIN cms_documents c ON c.id=o.product AND c.kind='course'":'';
  const transactions=await rows(`SELECT o.id,o.uid,COALESCE(s.name,'Unknown / archived account') AS student,o.product,COALESCE(${courseTitle}json_extract(${validData('v.data')},'$.title'),o.product) AS title,o.amount,o.state,o.created FROM orders o LEFT JOIN people s ON s.id=o.uid LEFT JOIN resources r ON r.id=o.product LEFT JOIN versions v ON v.resource=r.id AND v.version=r.current ${courseJoin} WHERE ${periodOrders.text} ORDER BY o.created DESC,o.id DESC LIMIT ? OFFSET ?`,...periodOrders.args,PAGE_SIZE,offset);
  const monthly=await rows(`SELECT strftime('%Y-%m',(o.created+19800000)/1000,'unixepoch') AS month,count(*) AS transactions,COALESCE(sum(CASE WHEN o.state IN('paid','refund requested') AND o.payment IS NOT NULL AND o.amount>0 THEN o.amount ELSE 0 END),0) AS recordedPaidPaise FROM orders o WHERE ${periodOrders.text} GROUP BY month ORDER BY month DESC LIMIT 120`,...periodOrders.args);
  let courseReports=[];
  if(hasCourses){
    const grants=hasEnrolments?'(SELECT count(DISTINCT e.uid) FROM cms_enrolments e WHERE e.product=c.id AND e.uid IN(SELECT id FROM cohort) AND e.revoked=0 AND e.expires>?)':'0';
    courseReports=await rows(`SELECT c.id,c.title,${grants} AS activeStudents,(SELECT count(*) FROM attempts a WHERE ${attemptWhere.text} AND a.resource IN(${courseLinks})) AS attempts,(SELECT COALESCE(sum(o.amount),0) FROM orders o WHERE o.product=c.id AND o.state IN('paid','refund requested') AND o.payment IS NOT NULL AND o.amount>0 AND ${periodOrders.text}) AS recordedPaidPaise FROM cms_documents c WHERE ${courseWhere.text} ORDER BY activeStudents DESC,attempts DESC,c.title,c.id LIMIT 50`,...(hasEnrolments?[now]:[]),...attemptWhere.args,...periodOrders.args,...courseWhere.args);
  }
  const recentStudents=await rows(`SELECT a.id,a.uid,s.name,a.resource,a.at,a.action,COALESCE(json_extract(${validData('v.data')},'$.title'),a.resource) AS title FROM (${activity}) a JOIN people s ON s.id=a.uid LEFT JOIN resources r ON r.id=a.resource LEFT JOIN versions v ON v.resource=r.id AND v.version=r.current WHERE ${activityWhere.text} ORDER BY a.at DESC,a.id DESC LIMIT 12`,...activityWhere.args);
  const auditFilter=" FROM events e LEFT JOIN people s ON s.id=e.uid WHERE e.created>=? AND e.created<? AND (s.role IN('owner','editor','evaluator') OR e.uid='system')";
  const auditTotal=(await get('SELECT count(*) AS n'+auditFilter,f.start,f.end)).n;
  const audit=await all("SELECT e.id,COALESCE(s.name,'System') AS actor,COALESCE(s.role,'system') AS role,e.action,substr(e.target,1,300) AS target,e.created"+auditFilter+' ORDER BY e.created DESC,e.id DESC LIMIT ? OFFSET ?',f.start,f.end,PAGE_SIZE,offset);
  const exams=await all(`SELECT DISTINCT x.value AS name FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current,json_each(${validData('v.data')},'$.papers') x WHERE x.type='text' ORDER BY name LIMIT 501`);
  const courses=hasCourses?await all("SELECT id,title FROM cms_documents WHERE kind='course' AND archived=0 ORDER BY title,id LIMIT 501"):[];
  return {generatedAt:now,filters:{from:f.from,to:f.to,course:f.course,exam:f.exam,status:f.status,page:f.page},summary,transactions,monthly,courseReports,recentStudents,audit,auditTotal,pageSize:PAGE_SIZE,
    options:{exams:exams.slice(0,500),courses:courses.slice(0,500)},availability:{courses:hasCourses,enrolments:hasEnrolments,liveRevenue:false},warnings:[
      'Payment records are test/legacy records. No live revenue total can be certified from the existing schema; live payments remain a Phase 5 dependency.',
      'Dates use IST. Registration counts use joined dates; attempts use start dates; transaction months use order creation, not a verified payment-settlement timestamp.',
      'Student totals exclude staff and guests. Active means a recorded read, mock or written-answer event in the selected period, not a login. Guest attempts are counted separately.',
      'Course/examination filters select linked resources and associated students. Paid/free status means a recorded non-refunded paid order, not a live-payment certification.',
      'Audit logs use only the date filter. Course revenue includes direct course-product orders only; shared resource and bundle orders are not attributed arbitrarily.',
      ...(!hasCourses?['Course storage is not present. Course totals are unavailable, not zero. Phase 2 has not begun.']:[]),
      ...(!hasEnrolments?['Enrolment storage is not present. Active grant counts are unavailable.']:[]),
      ...(courses.length>500 || exams.length>500?['Only the first 500 filter options are listed.']:[]),
      'Reports are live read queries, not an accounting snapshot. Course lists show up to 50 rows; recent learning activity shows 12 rows. A filtered scope over 10,000 resources requires narrower filters rather than returning partial totals.'
    ]};
}
