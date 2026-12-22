"use client";
import { useState } from 'react';
import { GraduationCap, Landmark, BookOpen, Library, CalendarDays, ArrowRight, Search, RotateCcw, FileText, CirclePlay } from 'lucide-react';
import { useApp, Link, href } from './shared';
import { PYQ_CATEGORIES, UGC_NET_SESSIONS, isPublishedPyq, matchesPyqSession, pyqCategory, pyqUrl, selectPyqs, httpsSource } from '../lib/pyqs.mjs';
import './pyqs.css';
import PyqWorksheet from './pyq-worksheet';
const icons = { 'ugc-net': GraduationCap, wbset: Landmark, jkset: Landmark, 'kerala-set': BookOpen, other: FileText, all: Library };

export default function Pyqs() {
  const { items = [], attempts = [], query, me, cms, go } = useApp();
  const category = PYQ_CATEGORIES.find(c => c.id === query.get('exam')) || PYQ_CATEGORIES[0];
  const session = ['ugc-net', 'all'].includes(category.id) ? UGC_NET_SESSIONS.find(s => s.id === query.get('session')) : null;
  const [search, setSearch] = useState(query.get('q') || '');
  const [year, setYear] = useState(query.get('year') || '');
  const [paper, setPaper] = useState(query.get('paper') || '');
  const all = items.filter(isPublishedPyq);
  const categoryItems = selectPyqs(all, { category: category.id });
  const results = selectPyqs(all, { category: category.id, session: session?.id, search, year, paper });
  const years = [...new Set(categoryItems.map(x => String(x.year)))].sort().reverse();
  const papers = [...new Set(categoryItems.flatMap(x => x.papers || []))].sort();
  const canManage = me?.role === 'owner' || me?.role === 'editor' && (!cms || cms.permissions?.includes('mocks'));
  const scoped = session ? categoryItems.filter(x => matchesPyqSession(x, session)) : categoryItems;
  if (category.id === 'ugc-net' && session?.id === 'june-2026' && query.get('mode') === 'worksheet') return <PyqWorksheet/>;
  return <section className="stack pyq-hub" aria-labelledby="pyq-title">
    <div className="pyq-heading"><div><p className="over">Previous-year questions</p><h1 id="pyq-title">Practise by exam. Prepare by session.</h1><p>Choose an examination, then open a published paper for interactive practice or a timed attempt.</p></div>{canManage && <Link className="btn" to="/admin">Manage PYQs</Link>}</div>
    <div className="pyq-layout">
      <nav className="pyq-nav" aria-label="PYQ examinations"><p className="over">Examinations</p>{PYQ_CATEGORIES.map(c => {
        const Icon = icons[c.id];
        const count = c.id === 'all' ? all.length : all.filter(x => pyqCategory(x) === c.id).length;
        return <Link key={c.id} to={pyqUrl({ category: c.id })} className={'pyq-category' + (c.id === 'ugc-net' ? ' pyq-featured' : '')} aria-current={category.id === c.id ? 'page' : undefined}><Icon aria-hidden="true" size={25}/><span><strong>{c.label}</strong><small>{c.description}</small></span><span className="pyq-count" aria-label={count + ' published papers'}>{count}</span></Link>;
      })}</nav>
      <div className="pyq-content stack">
        <div className="pyq-section-heading"><div><p className="over">Paper collection</p><h2>{category.label}</h2></div><span className="meta">{categoryItems.length} published {categoryItems.length === 1 ? 'paper' : 'papers'}</span></div>
        {category.id === 'ugc-net' && <div className="pyq-sessions" aria-label="UGC NET 2026 sessions">{UGC_NET_SESSIONS.map(s => {
          const quizzes = categoryItems.filter(x => matchesPyqSession(x, s) && x.kind === 'mock' && x.count > 0);
          return <article className={'pyq-session card' + (session?.id === s.id ? ' pyq-selected' : '')} key={s.id}><div className="pyq-session-top"><CalendarDays aria-hidden="true"/><span className="over">UGC NET</span></div><h3>{s.label}</h3><p>Anthropology &amp; General Paper</p><span className={'pyq-status' + (quizzes.length ? ' pyq-ready' : '')}>{quizzes.length ? quizzes.length + (quizzes.length === 1 ? ' interactive paper' : ' interactive papers') : s.id === 'june-2026' ? 'Official-paper worksheet available (ungraded)' : 'Verified paper and answer key pending'}</span><Link className="btn primary" to={pyqUrl({ category: 'ugc-net', session: s.id })} aria-current={session?.id === s.id ? 'page' : undefined}>View {s.label}<ArrowRight aria-hidden="true" size={17}/></Link>{s.id === 'june-2026' && <Link className="btn" to="/pyqs?exam=ugc-net&session=june-2026&mode=worksheet">Start June practice sheet</Link>}{s.source && <a className="pyq-source" href={s.source} target="_blank" rel="noopener noreferrer">Official Anthropology PDF (opens new tab)</a>}</article>;
        })}</div>}
        <form className="pyq-filters" role="search" aria-label="Search previous-year papers" onSubmit={e => { e.preventDefault(); go(pyqUrl({ category: category.id, session: session?.id, search, year, paper })); }}>
          <label className="pyq-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search PYQs" placeholder="Search papers, topics or shifts" value={search} onChange={e => setSearch(e.target.value)}/></label>
          <label className="pyq-select">Year<select value={year} onChange={e => setYear(e.target.value)}><option value="">All years</option>{[...new Set([...years, ...(year ? [year] : [])])].sort().reverse().map(y => <option key={y}>{y}</option>)}</select></label>
          <label className="pyq-select">Paper<select value={paper} onChange={e => setPaper(e.target.value)}><option value="">All papers</option>{[...new Set([...papers, ...(paper ? [paper] : [])])].map(p => <option key={p}>{p}</option>)}</select></label>
          <button type="submit">Apply filters</button><Link className="btn" to={pyqUrl({ category: category.id })}><RotateCcw size={15} aria-hidden="true"/>Reset</Link>
        </form>
        <div className="pyq-section-heading"><h3>{session ? session.label + ' papers' : 'Published papers'}</h3><span className="meta" role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</span></div>
        {results.length ? <div className="pyq-results">{results.map(x => {
          const quiz = x.kind === 'mock' && x.count > 0;
          const active = attempts.find(a => a.resource === x.id && !a.finished);
          return <article key={x.id} className="card pyq-paper stack"><div className="over">{x.year} {x.session || ''}{x.shift ? ' | ' + x.shift : ''}</div><h3>{x.title}</h3><p>{x.description || x.topics || (x.papers || []).join(' / ')}</p><div className="meta">{(x.papers || []).join(' / ')}{quiz ? ' | ' + x.count + ' questions | ' + Math.ceil(x.durationSeconds / 60) + ' min' : ''} | {x.access || 'Free'}</div><div className="row">{quiz ? <Link className="btn primary" to={href(x)}><CirclePlay size={18} aria-hidden="true"/>Open interactive quiz</Link> : x.kind !== 'mock' ? <Link className="btn" to={href(x)}><FileText size={18} aria-hidden="true"/>Open paper</Link> : <span className="meta">Questions are not yet available.</span>}{active && quiz && <Link className="btn" to={'/attempt/' + encodeURIComponent(active.id)}>Resume attempt</Link>}{httpsSource(x.source) && <a className="pyq-source" href={httpsSource(x.source)} target="_blank" rel="noopener noreferrer">Source</a>}</div></article>;
        })}</div> : <div className="card pyq-empty" role="status"><FileText size={30} aria-hidden="true"/><h3>{scoped.length ? 'No papers match these filters' : (session ? session.label : category.label) + ': paper not published yet'}</h3><p>{scoped.length ? 'Try another search or reset the filters.' : session?.id === 'june-2026' ? 'Use Start June practice sheet above to read the official paper and save your answers. A separately scored quiz requires the verified answer key to be imported.' : 'A scored quiz will appear after the verified paper and answer key are published here. Practice samples are not presented as previous-year questions.'}</p>{canManage && !scoped.length && <p>In Admin, create a mock test, enter its year and session, add the source and verified answers, then publish it.</p>}</div>}
        <p className="meta pyq-footnote">Interactive papers use the academy's existing practice, timed-test, saved-attempt and feedback system. Availability and access follow each published paper's settings.</p>
      </div>
    </div>
  </section>;
}
