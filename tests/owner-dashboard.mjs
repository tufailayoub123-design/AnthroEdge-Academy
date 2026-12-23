import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handler} from '../lib/server.mjs';
import {base} from '../lib/defaults.mjs';
import {ownerDashboard,dashboardFilters,dashboardCsv,OWNER_SECTIONS,FILTER_KEY} from '../lib/owner-dashboard.mjs';
const at=s=>Date.parse(s+'T12:00:00+05:30');
const now=at('2026-12-23'),range={from:'2026-12-01',to:'2026-12-23'};
function fixture(optional=true){
  const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync('drizzle/0000_academy.sql','utf8'));
  if(optional)db.exec(fs.readFileSync('drizzle/0001_owner_cms.sql','utf8'));
  const insert=(table,values)=>db.prepare('INSERT INTO '+table+' VALUES('+values.map(()=>'?').join(',')+')').run(...values);
  for(const [id,role,joined,active] of [['owner','owner','2026-11-01',1],['editor','editor','2026-11-01',1],['grader','evaluator','2026-11-01',1],['alice','student','2026-12-02',1],['bob','student','2026-12-10',0],['carol','student','2026-11-05',1]])insert('people',['u:'+id,id+'@example.test',id,role,at(joined),active]);
  insert('settings',['seed','true']);
  for(const [id,paper,kind] of [['net','UGC NET','mock'],['set','WBSET','mock'],['note','UGC NET','note']]){
    insert('resources',[id,kind,1,'published',0,now,null]);insert('versions',[id,1,JSON.stringify({...base(kind),kind,title:id+' material',papers:[paper],access:'Free',sample:false}),now]);
  }
  if(optional){
    for(const [id,res] of [['c-net','net'],['c-set','set']]){
      const data=JSON.stringify({title:id,slug:'/courses/'+id,value:{description:'Test fixture',units:[{title:'Unit',chapters:[{title:'Chapter',locked:false,resources:[res,res]}]}]}});
      db.prepare('INSERT INTO cms_documents(id,kind,slug,title,draft,revision,published,published_revision,updated,updated_by) VALUES(?,?,?,?,?,1,?,1,?,?)').run(id,'course','/courses/'+id,id,data,data,now,'u:owner');
    }
    insert('cms_enrolments',['u:alice','c-net',now+86400000,0,'u:owner',now]);
    insert('cms_enrolments',['u:bob','c-net',now-1,0,'u:owner',now]);
    insert('cms_enrolments',['u:carol','c-set',now+86400000,0,'u:owner',now]);
  }
  for(const [id,user,product,amount,state,payment,date] of [
    ['a','alice','net',10000,'paid','pay_a','2026-12-05'],['b','bob','c-net',20000,'paid','pay_b','2026-12-06'],
    ['c','alice','net',90000,'pending',null,'2026-12-07'],['d','alice','net',30000,'refunded','pay_d','2026-12-08'],
    ['e','carol','set',40000,'paid',null,'2026-12-09'],['f','alice','net',7000,'paid','pay_f','2026-11-20'],
    ['g','bob','c-net',5000,'refund requested','pay_g','2026-12-08']
  ])insert('orders',[id,'u:'+user,product,amount,now+86400000,state,payment,at(date)]);
  for(const [id,user,res,date,done] of [['one','u:alice','net','2026-12-07',true],['two','u:bob','set','2026-12-08',false],['three','g:guest','set','2026-12-09',true],['old','u:carol','net','2026-11-01',true]]){
    insert('attempts',[id,user,res,1,'exam',at(date),at(date)+3600000,done?at(date)+60000:null,'{}',null,null,0]);
  }
  for(const [user,action,target,date] of [['u:alice','read','net','2026-12-10'],['u:carol','read','set','2026-12-10'],['u:owner','store','note','2026-12-15'],['u:editor','published','net','2026-12-16'],['u:carol','profile','carol','2026-12-17']])db.prepare('INSERT INTO events(uid,action,target,created) VALUES(?,?,?,?)').run(user,action,target,at(date));
  const get=async(s,...v)=>db.prepare(s).get(...v),all=async(s,...v)=>db.prepare(s).all(...v);
  const ctx={get,all,now,me:db.prepare("SELECT * FROM people WHERE role='owner'").get()};
  const env={ACADEMY_OWNER_EMAIL:'owner@example.test',DB:{prepare(s){return{bind(...v){const q=db.prepare(s);return{first:()=>q.get(...v),all:()=>({results:q.all(...v)}),run:()=>q.run(...v)}}}},batch(ops){db.exec('BEGIN');try{const result=ops.map(o=>o.run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}},BUCKET:{get:()=>null}};
  async function call(user,op='owner-dashboard',body=range,extra={}){
    const headers={'Content-Type':'application/json','X-Academy':'1',Origin:'https://academy.test',...extra};
    if(user!=='guest'){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=user+'@example.test';}
    const res=await handler(new Request('https://academy.test/api?op='+op,{method:'POST',headers,body:JSON.stringify(body)}),env);
    return {status:res.status,headers:res.headers,body:await res.json()};
  }
  return {db,ctx,call};
}
test('Actual counts, role exclusions, recorded revenue and refunds are correct',async()=>{
  const {ctx}=fixture();const d=await ownerDashboard(ctx,range),s=d.summary;
  assert.equal(s.students,3);assert.equal(s.enabledStudents,2);assert.equal(s.activeStudents,3);assert.equal(s.newStudents,2);
  assert.equal(s.paidStudents,2);assert.equal(s.freeStudents,1);assert.equal(s.attempts,3);assert.equal(s.submitted,2);assert.equal(s.guestAttempts,1);
  assert.equal(s.recordedPaidPaise,35000);assert.equal(s.recordedLifetimePaise,42000);assert.equal(s.refundedPaise,30000);
  assert.equal(s.courses,2);assert.equal(s.activeGrants,2);assert.equal(d.availability.liveRevenue,false);assert.equal(d.auditTotal,2);
  assert.equal(d.monthly[0].recordedPaidPaise,35000);assert.equal(d.transactions.length,6);
});
test('Course and examination filters use exact relationships without double counting',async()=>{
  const {ctx}=fixture();const d=await ownerDashboard(ctx,{...range,course:'c-net',exam:'UGC NET'});
  assert.equal(d.summary.students,3); // carol has a historical attempt in this course resource.
  assert.equal(d.summary.attempts,1);assert.equal(d.summary.guestAttempts,0);assert.equal(d.summary.courses,1);
  assert.equal(d.summary.recordedPaidPaise,35000);assert.equal(d.courseReports[0].recordedPaidPaise,25000);
  assert.equal(d.courseReports[0].attempts,1);assert.equal(d.courseReports[0].activeStudents,1);
  assert.equal(d.auditTotal,2); // Audit intentionally ignores course/status filters.
  const none=await ownerDashboard(ctx,{...range,course:'c-net',exam:'WBSET'});
  assert.equal(none.summary.attempts,0);assert.equal(none.summary.courses,0);
});
test('Enabled, suspended, recorded-paid and free student cohorts are distinct',async()=>{
  const {ctx}=fixture();
  for(const [status,count] of [['enabled',2],['suspended',1],['paid',2],['free',1]])assert.equal((await ownerDashboard(ctx,{...range,status})).summary.students,count);
  const d=await ownerDashboard(ctx,{...range,status:'suspended'});assert.equal(d.summary.attempts,1);assert.equal(d.summary.recordedPaidPaise,25000);assert.equal(d.summary.guestAttempts,0);
});
test('Missing later-phase schemas produce unavailable values, not invented zeros or errors',async()=>{
  const {ctx}=fixture(false);const d=await ownerDashboard(ctx,range);
  assert.equal(d.summary.courses,null);assert.equal(d.summary.activeGrants,null);assert.equal(d.summary.students,3);assert.equal(d.availability.courses,false);
  await assert.rejects(()=>ownerDashboard(ctx,{...range,course:'c-net'}),e=>e.status===400);
});
test('IST boundaries include the entire selected end day but exclude next midnight',async()=>{
  const {ctx,db}=fixture();const start=Date.parse('2026-12-23T00:00:00+05:30');
  for(const [id,time] of [['start',start],['last',start+86400000-1],['next',start+86400000]])db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)').run(id,'u:alice','net',100,now+86400000,'paid','pay_'+id,time);
  const d=await ownerDashboard(ctx,{from:'2026-12-23',to:'2026-12-23'});assert.equal(d.summary.recordedPaidPaise,200);assert.equal(d.summary.transactions,2);
});
test('Owner API enforces roles, suspension, cross-origin checks and privacy headers',async()=>{
  const {call}=fixture();
  for(const role of ['guest','alice','editor','grader','bob'])assert.equal((await call(role)).status,403);
  const success=await call('owner');assert.equal(success.status,200);assert.match(success.headers.get('Cache-Control'),/no-store/);assert.equal(success.headers.get('X-Robots-Tag'),'noindex');
  assert.equal((await call('owner','owner-dashboard',range,{Origin:'https://attacker.test'})).status,403);
  assert.equal((await call('owner','owner-dashboard',range,{'X-Academy':'0'})).status,403);
  assert.equal((await call('alice','owner-dashboard',{...range,role:'owner'})).status,403);
});
test('Disabled owner cannot read the API or direct reporting service',async()=>{
  const {call,db,ctx}=fixture();db.prepare("UPDATE people SET active=0 WHERE role='owner'").run();
  assert.equal((await call('owner')).status,403);await assert.rejects(()=>ownerDashboard({...ctx,me:{...ctx.me,active:0}},range),e=>e.status===403);
});
test('Validation and bound filters resist malformed and SQL-injection inputs',async()=>{
  const {ctx,db,call}=fixture();
  for(const bad of [null,[],{from:'2026-02-30'},{to:'2026-01-01',from:'2026-02-01'},{status:'owner'},{page:-1},{page:1.5},{exam:{}},{course:[]},{from:"2026-12-01'; DROP TABLE people;--"}])assert.equal((await call('owner','owner-dashboard',bad)).status,400);
  const d=await ownerDashboard(ctx,{...range,exam:"UGC NET' OR 1=1 --"});assert.equal(d.summary.students,0);assert.equal(d.summary.attempts,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM people').get().n,6);
});
test('Owner filter preferences persist server-side and students cannot write them',async()=>{
  const {call}=fixture();const value={...range,status:'enabled',course:'',exam:'',page:1};
  assert.equal((await call('alice','remember',{id:FILTER_KEY,value})).status,403);
  assert.equal((await call('owner','remember',{id:FILTER_KEY,value:{status:'made-up'}})).status,400);
  assert.equal((await call('owner','remember',{id:FILTER_KEY,value})).status,200);
  assert.deepEqual((await call('owner','init',{})).body.saved[FILTER_KEY],value);
  assert.equal((await call('alice','init',{})).body.saved[FILTER_KEY],undefined);
});
test('Reports preserve every content, order, account and attempt row',async()=>{
  const {ctx,db}=fixture();const names=['people','resources','versions','attempts','private_state','submissions','settings','uploads','events','orders','inbox','cms_documents','cms_enrolments'];
  const snapshot=()=>JSON.stringify(names.map(n=>[n,db.prepare('SELECT * FROM '+n+' ORDER BY rowid').all()]));
  const before=snapshot();await ownerDashboard(ctx,range);await ownerDashboard(ctx,{...range,status:'free'});assert.equal(snapshot(),before);
});
test('Reports paginate and CSV export neutralises spreadsheet formulas',async()=>{
  const {ctx,db}=fixture();for(let i=0;i<25;i++)db.prepare('INSERT INTO events(uid,action,target,created) VALUES(?,?,?,?)').run('u:owner','fixture','t'+i,now+i);
  const a=await ownerDashboard(ctx,range),b=await ownerDashboard(ctx,{...range,page:2});assert.equal(a.audit.length,12);assert.equal(b.audit.length,12);assert(!a.audit.some(x=>b.audit.some(y=>x.id===y.id)));assert.equal(a.auditTotal,27);
  const csv=dashboardCsv([{name:'=HYPERLINK("https://bad")',amount:100}],['name','amount']);assert.match(csv,/"'=HYPERLINK/);assert.match(csv,/"100"/);
});
test('25 sections describe dependencies and original management routes remain',()=>{
  assert.equal(OWNER_SECTIONS.length,25);assert(OWNER_SECTIONS.some(x=>x[0]==='courses' && !x[2] && x[3]===2));
  const s=fs.readFileSync('app/academy.jsx','utf8');assert(s.includes('page === "owner"'));assert(s.includes('page === "admin"'));assert(s.includes('page === "pyqs"'));assert(s.includes('["test", "attempt"].includes(page)'));
  const admin=fs.readFileSync('app/admin.jsx','utf8');assert(admin.includes('useState(query.get("tab")'));assert(admin.includes('resources.filter(x => !query.get("filter")'));
});
