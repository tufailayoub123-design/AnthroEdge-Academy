"use client";
import React,{useState} from 'react';
import {ShieldCheck,RefreshCw,Download,ArrowUpRight,LockKeyhole} from 'lucide-react';
import {api,useApp,useLoad,Link,SignIn,saveAs} from './shared';
import {OWNER_SECTIONS,FILTER_KEY,dashboardFilters,dashboardCsv} from '../lib/owner-dashboard.mjs';
import './owner-dashboard.css';
const money = n => n == null ? 'Unavailable' : new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n/100);
const date = n => new Date(n).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
function initial(saved){try{const {from,to,course,exam,status}=dashboardFilters(saved?.[FILTER_KEY]);return {from,to,course,exam,status,page:1};}catch{const {from,to}=dashboardFilters();return {from,to,course:'',exam:'',status:'all',page:1};}}
export default function OwnerDashboard(){
  const {me}=useApp();
  if(!me)return <section className="stack narrow owner-gate"><ShieldCheck size={40}/><h1>Owner Dashboard</h1><p>Sign in with the verified AnthroEdge Academy owner account. This area is not available to students or editors.</p><SignIn/></section>;
  if(me.role!=='owner' || !me.active)return <section className="stack narrow owner-gate"><LockKeyhole size={40}/><h1>Owner access required</h1><p>Your account does not have permission to view student reports, financial records or this dashboard.</p><Link className="btn" to="/dashboard">Return to learning</Link></section>;
  return <OwnerWorkspace/>;
}
function OwnerWorkspace(){
  const {me,query,saved,notify,guard}=useApp();
  const [filters,setFilters]=useState(()=>initial(saved)),[draft,setDraft]=useState(()=>initial(saved)),[tick,refresh]=useState(0),[navSearch,setNavSearch]=useState('');
  const [data,,error]=useLoad('owner-dashboard',filters,tick);
  const selected=OWNER_SECTIONS.find(x=>x[0]===query.get('section')) || OWNER_SECTIONS[0];
  const [key,label,target,phase,description]=selected;
  const internal=['overview','transactions','activity','enrolments'].includes(key);
  function apply(e){e.preventDefault();guard(async()=>{dashboardFilters(draft);setFilters({...draft,page:1});});}
  function reset(){const next=initial({});setDraft(next);setFilters(next);refresh(n=>n+1);}
  function download(name,rows,columns){saveAs(name,dashboardCsv(rows,columns),'text/csv;charset=utf-8');}
  return <div className="owner-shell">
    <aside className="owner-nav" aria-label="Owner management sections"><div className="owner-nav-title"><ShieldCheck size={23}/><strong>Owner workspace</strong></div><p className="meta">AnthroEdge Academy</p><input type="search" aria-label="Find a management section" placeholder="Find a section" value={navSearch} onChange={e=>setNavSearch(e.target.value)}/><nav>{OWNER_SECTIONS.filter(x=>x[1].toLowerCase().includes(navSearch.toLowerCase())).map(([id,name,url,p])=><Link key={id} to={'/owner?section='+id} aria-current={key===id?'page':undefined}><span>{name}</span>{!url && !['overview','transactions','activity','enrolments'].includes(id) && <small>Phase {p}</small>}</Link>)}</nav><Link className="btn" to="/">View existing website</Link></aside>
    <section className="owner-main stack" id="owner-content">
      <header className="owner-heading"><div><p className="over">Phase 1 / 13 · Owner review pending</p><h1>{label}</h1><p>Welcome, {me.name}. Your educational content and student links stay in place.</p></div><span className="owner-badge"><ShieldCheck size={17}/>Owner only</span></header>
      <div className="owner-notice" role="note"><strong>Existing website, controlled updates.</strong> Phase 2 course locking and later modules have not started. Payment records are test/legacy data, not certified live revenue.</div>
      {!internal && <section className="card stack owner-module"><h2>{label}</h2><p>{description}</p>{target?<><Link className="btn primary" to={target}>Open existing tool <ArrowUpRight size={17}/></Link><p className="meta">Existing-tool access does not mean every requested enhancement is finished. Legacy saves can affect published content immediately; this phase does not change those tools.</p></>:<p className="owner-dependency"><LockKeyhole size={18}/>Requires your approval of Phase {phase}. No simulated management controls are provided.</p>}</section>}
      {internal && <>
        <form className="owner-filters card" onSubmit={apply} aria-label="Dashboard filters">
          <label>From (IST)<input aria-label="From date" type="date" value={draft.from} onChange={e=>setDraft({...draft,from:e.target.value})}/></label>
          <label>Through (IST)<input aria-label="Through date" type="date" value={draft.to} onChange={e=>setDraft({...draft,to:e.target.value})}/></label>
          <label>Course<select aria-label="Course filter" value={draft.course} disabled={data?.availability.courses===false} onChange={e=>setDraft({...draft,course:e.target.value})}><option value="">All courses</option>{data?.options.courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}{draft.course && data && !data.options.courses.some(c=>c.id===draft.course) && <option value={draft.course}>Previously selected course</option>}</select></label>
          <label>Examination category<select aria-label="Examination category" value={draft.exam} onChange={e=>setDraft({...draft,exam:e.target.value})}><option value="">All examinations</option>{data?.options.exams.map(e=><option key={e.name}>{e.name}</option>)}{draft.exam && data && !data.options.exams.some(e=>e.name===draft.exam) && <option>{draft.exam}</option>}</select></label>
          <label>Student status<select aria-label="Student status" value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>{[['all','All students'],['enabled','Enabled accounts'],['suspended','Suspended accounts'],['paid','Recorded purchasers'],['free','No recorded purchase']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
          <div className="owner-filter-actions"><button className="primary" type="submit">Apply filters</button><button type="button" onClick={reset}>Reset</button><button type="button" onClick={()=>guard(async()=>{await api('remember',{id:FILTER_KEY,value:filters});notify('Applied filters saved to your owner account.');})}>Remember filters</button><button type="button" aria-label="Refresh dashboard" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>Refresh</button></div>
        </form>
        {error?<div className="card" role="alert"><h2>Dashboard could not load</h2><p>{error}</p><button onClick={reset}>Reset filters and retry</button></div>:!data?<p role="status">Loading owner reports from the database...</p>:<>
          <p className="meta" role="status">Showing {filters.from} through {filters.to}, IST. Updated {date(data.generatedAt)}. No sample statistics are generated.</p>
          {key==='overview' && <>
            <div className="owner-stats">{[
              ['Total registered students',data.summary.students,'Current student cohort; staff and guests excluded.'],
              ['Active students',data.summary.activeStudents,'Recorded learning activity in the date range.'],
              ['New registrations',data.summary.newStudents,'Joined within the selected dates.'],
              ['Paid students · recorded',data.summary.paidStudents,'Recorded purchase, including test/legacy orders.'],
              ['Free students · recorded',data.summary.freeStudents,'No recorded non-refunded paid order.'],
              ['Live revenue',null,'Unavailable until verified payment provenance in Phase 5.'],
              ['Recorded transaction total',money(data.summary.recordedPaidPaise),'Test/legacy paid orders in the selected dates.'],
              ['Total courses',data.summary.courses,'Actual course records only; mock tests are not courses.'],
              ['Mock test attempts',data.summary.attempts,data.summary.submitted+' submitted; '+data.summary.guestAttempts+' guest attempts.'],
              ['Enabled student accounts',data.summary.enabledStudents,'Account status, separate from learning activity.'],
              ['Active access grants',data.summary.activeGrants,'Non-revoked, unexpired manual grants if recorded.'],
              ['Recorded refunds',money(data.summary.refundedPaise),'Refunded order amounts in the date range.'],
            ].map(([title,value,note])=><article className="card owner-stat" key={title}><h2>{title}</h2><strong>{value??'Unavailable'}</strong><p>{note}</p></article>)}</div>
            <section className="card stack"><div className="owner-between"><h2>Monthly recorded transactions</h2><button onClick={()=>download('monthly-test-legacy-transactions.csv',data.monthly,['month','transactions','recordedPaidPaise'])}><Download size={16}/>Export CSV</button></div><p className="meta">Amounts are test/legacy records grouped by order-created month (IST), not live revenue or settlement dates. CSV amounts are in paise.</p><ReportTable columns={['Month','Orders','Recorded paid amount']} rows={data.monthly.map(m=>[m.month,m.transactions,money(m.recordedPaidPaise)])} empty="No transaction records in this period."/></section>
            <section className="card stack"><h2>Course-wise records and popularity</h2><p className="meta">Ranked by current manual enrolments, then period attempts. Direct course-order revenue only. Shared resources may appear in more than one course's attempt count.</p>{data.availability.courses?<ReportTable columns={['Course','Active enrolled students','Attempts','Recorded paid amount']} rows={data.courseReports.map(c=>[c.title,c.activeStudents,c.attempts,money(c.recordedPaidPaise)])} empty="No matching course records. No courses have been invented."/>:<p>Course storage is not active in this database. This report depends on Phase 2.</p>}</section>
            <section className="card stack"><h2>Recent student activity</h2><ReportTable columns={['Student','Activity','Resource','Time (IST)']} rows={data.recentStudents.map(a=>[a.name,a.action,a.title,date(a.at)])} empty="No matching recorded learning activity."/></section>
          </>}
          {(key==='overview' || key==='transactions') && <section className="card stack"><div className="owner-between"><h2>Recent transactions</h2><button onClick={()=>download('transactions-page-'+filters.page+'.csv',data.transactions,['id','student','title','amount','state','created'])}><Download size={16}/>Export this page</button></div><p className="meta">Read-only test/legacy records. CSV amount is in paise. Opening this report does not charge students, refund payments or change access.</p><ReportTable columns={['Student','Product','Amount','Status','Created (IST)']} rows={data.transactions.map(t=>[t.student,t.title,money(t.amount),t.state,date(t.created)])} empty="No transactions on this page."/><Pagination page={filters.page} total={data.summary.transactions} size={data.pageSize} set={p=>setFilters({...filters,page:p})}/></section>}
          {(key==='overview' || key==='activity') && <section className="card stack"><div className="owner-between"><h2>Administrative activity</h2><button onClick={()=>download('admin-activity-page-'+filters.page+'.csv',data.audit,['id','actor','role','action','target','created'])}><Download size={16}/>Export this page</button></div><p className="meta">Existing audit events. Only the date filter applies to this log; course and student-status filters do not hide administrative actions.</p><ReportTable columns={['Actor','Role','Action','Target','Time (IST)']} rows={data.audit.map(a=>[a.actor,a.role,a.action,a.target,date(a.created)])} empty="No administrative events on this page."/><Pagination page={filters.page} total={data.auditTotal} size={data.pageSize} set={p=>setFilters({...filters,page:p})}/></section>}
          {key==='enrolments' && <section className="card stack"><h2>Existing enrolment records</h2><p>{data.summary.activeGrants==null?'Enrolment storage is not present.':data.summary.activeGrants+' active manual access grants match this student cohort.'}</p><p>New grants, expiry changes, course locks and unlocks are not part of Phase 1. They require your approval of Phase 2.</p></section>}
          <details className="card owner-definitions"><summary>Metric definitions, scope and known dependencies</summary>{data.warnings.map(w=><p key={w}>{w}</p>)}</details>
        </>}
      </>}
    </section>
  </div>;
}
function ReportTable({columns,rows,empty}){return rows.length?<div className="owner-table" tabIndex={0} role="region" aria-label={columns.join(', ')+' report'}><table><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??'Unavailable'}</td>)}</tr>)}</tbody></table></div>:<p className="owner-empty">{empty}</p>;}
function Pagination({page,total,size,set}){return <div className="owner-pagination"><button disabled={page<=1} onClick={()=>set(page-1)}>Previous page</button><span>Page {page} · {total} records</span><button disabled={page*size>=total} onClick={()=>set(page+1)}>Next page</button></div>;}
