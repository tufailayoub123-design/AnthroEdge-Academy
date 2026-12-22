"use client";
import React, { useState } from 'react';
import { api, useApp, useLoad, Load, Link } from './shared';
import { clone, displayTime, newBlock, newDocument } from './cms-controls';
import DocumentEditor from './cms-editor';
import { MediaLibrary, EditorPermissions, Students } from './cms-management';

export default function CmsAdmin({ legacy }) {
  const { me, cms, settings, guard } = useApp();
  const [tab, setTab] = useState('Dashboard Overview');
  const [tick, setTick] = useState(0);
  const [edit, setEdit] = useState(null);
  if (!me || me.role === 'student') return <section className="stack narrow"><h1>Academy administration</h1><p>{me ? 'Your account has student access.' : 'Sign in with the authorised academy account.'}</p>{!me && <a className="btn primary" href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">Sign in</a>}<Link to="/">Academy home</Link></section>;
  const owner = me.role === 'owner';
  const has = permission => owner || cms?.permissions?.includes(permission);
  const links = [
    ['Dashboard Overview', true], ['Edit Website', has('design')], ['Manage Pages', has('design')], ['Manage Courses', has('courses')],
    ['Manage Study Notes', has('notes'), 'Materials', 'note'], ['Manage Question Banks', has('questions') || has('mocks'), 'Question bank'],
    ['Manage Mock Tests', has('mocks'), 'Materials', 'mock'], ['Manage PYQs', has('mocks'), 'Materials', 'pyq'],
    ['Manage Students', owner], ['Manage Editors', owner], ['Payments and Pricing', owner, 'Payments'], ['Media Library', has('media')],
    ['Announcements', has('design')], ['Website Appearance', has('design')], ['Analytics and Reports', owner, 'Analytics'],
    ['SEO Settings', has('design')], ['Backup and Restore', owner, 'Backups'], ['Website Settings', owner, 'Site settings'],
  ];
  function switchTab(next) {
    if (edit && !window.confirm('Leave the editor? Only saved drafts are retained.')) return;
    setEdit(null); setTab(next);
  }
  function create(kind) { return guard(async () => { setEdit(await api('cms-save', { kind, data: newDocument(kind, settings) })); setTick(n => n + 1); }); }
  return <div className="cms-shell"><aside className="cms-nav"><h2>Academy owner desk</h2>
    {links.filter(item => item[1]).map(([label, , old, filter]) => old ? <Link key={label} to={'/admin/academy?tab=' + encodeURIComponent(old) + (filter ? '&filter=' + filter : '')}>{label}</Link> : <button key={label} aria-current={tab === label ? 'page' : undefined} onClick={() => switchTab(label)}>{label}</button>)}
    <Link to="/">View published website</Link>
  </aside><div className="cms-main stack"><div className="between"><div><p className="over">AnthroEdge Academy CMS</p><h1>{edit ? edit.title : tab}</h1></div><span className="meta">{owner ? 'Owner' : cms?.approval ? 'Editor | owner approval required' : 'Editor'}</span></div>
    {edit ? <DocumentEditor key={edit.id} original={edit} legacy={legacy} close={() => { setEdit(null); setTick(n => n + 1); }} /> : tab === 'Media Library' ? <MediaLibrary /> : tab === 'Manage Editors' ? <EditorPermissions /> : tab === 'Manage Students' ? <Students /> : <Documents key={tab + tick} tab={tab} edit={setEdit} create={create} has={has} />}
  </div></div>;
}

function Documents({ tab, edit, create, has }) {
  const { guard, settings, notify } = useApp();
  const [tick, setTick] = useState(0);
  const [data, , error] = useLoad('cms-list', {}, tick);
  const [search, setSearch] = useState('');
  const [trash, setTrash] = useState(false);
  if (!data) return <Load error={error} />;
  const documents = data.documents;
  const overview = tab === 'Dashboard Overview';
  const kind = tab === 'Manage Courses' ? 'course' : ['Website Appearance', 'Announcements'].includes(tab) ? 'theme' : 'page';
  async function editTheme() {
    let doc = documents.find(item => item.kind === 'theme');
    if (doc?.archived) { notify('Restore the appearance item from the recycle bin before editing.'); setTrash(true); return; }
    if (!doc) doc = await api('cms-save', { kind: 'theme', data: newDocument('theme', settings) });
    edit(doc);
  }
  async function editHome() {
    let doc = documents.find(item => item.kind === 'page' && item.slug === '/');
    if (doc?.archived) { notify('Restore the homepage from the recycle bin before editing.'); setTrash(true); return; }
    if (!doc) doc = await api('cms-save', { kind: 'page', data: { title: 'Homepage', slug: '/', value: { description: 'AnthroEdge Academy', blocks: [newBlock('legacy-home')] } } });
    edit(doc);
  }
  async function duplicate(doc) {
    const next = clone(doc.draft);
    next.title += ' (copy)';
    next.slug = (next.slug === '/' ? '/home' : next.slug) + '-copy-' + crypto.randomUUID().slice(0, 6);
    if (next.value.blocks) next.value.blocks = next.value.blocks.filter(block => block.type !== 'legacy-home');
    edit(await api('cms-save', { kind: doc.kind, data: next }));
  }
  const visible = documents.filter(doc => (overview || doc.kind === kind) && !!doc.archived === trash && (doc.title + ' ' + doc.slug).toLowerCase().includes(search.toLowerCase()));
  return <><div className="card stack"><p>{overview ? 'Manage the existing academy from one place. Published content stays live while you edit drafts.' : tab === 'SEO Settings' ? 'Edit a page title and SEO description in its editor. Publish the page to update its public metadata.' : kind === 'theme' ? 'Edit branding, navigation, announcements, colours and typography. Save a draft, preview it, then publish.' : kind === 'course' ? 'Organise existing resources into units and chapters. Individual resource access settings are retained. Paid courses currently use manual access grants, not live checkout.' : 'Create pages with editable sections. The homepage starts with your original layout, not a replacement.'}</p>
    <div className="row">{has('design') && <><button onClick={() => guard(editHome)}>Edit homepage</button><button onClick={() => guard(editTheme)}>Edit website appearance</button></>}{has('design') && kind === 'page' && <button className="primary" onClick={() => create('page')}>Create page</button>}{has('courses') && kind === 'course' && <button className="primary" onClick={() => create('course')}>Create course</button>}</div>
  </div>
  {overview && <div className="grid">{[['Saved pages', documents.filter(doc => doc.kind === 'page' && !doc.archived).length], ['Published items', documents.filter(doc => doc.published && !doc.archived).length], ['Awaiting approval', documents.filter(doc => doc.review === 'pending' && !doc.archived).length]].map(([label, count]) => <div className="card" key={label}><h3>{label}</h3><strong className="cms-stat">{count}</strong></div>)}</div>}
  <div className="row"><input aria-label="Search CMS content" placeholder="Search by title or URL" value={search} onChange={event => setSearch(event.target.value)} /><label><input type="checkbox" checked={trash} onChange={event => setTrash(event.target.checked)} />Recycle bin</label></div>
  {!visible.length && <p>No matching CMS items. Your existing notes, examinations and student records remain available through the menu.</p>}
  {visible.map(doc => <article className="card stack" key={doc.id}><div className="between"><h3>{doc.title}</h3><span className="over">{doc.kind} | Draft v{doc.revision}{doc.published ? ' | Live v' + doc.published_revision : ''}</span></div><p className="meta">{doc.slug} | Saved {displayTime(doc.updated)}{doc.due ? ' | Scheduled ' + displayTime(doc.due) : ''}{doc.review === 'pending' ? ' | Awaiting owner approval' : ''}</p><div className="row">
    {doc.archived ? <button onClick={() => guard(async () => { await api('cms-recover', { id: doc.id, revision: doc.revision }); setTick(n => n + 1); })}>Restore as draft</button> : <><button onClick={() => edit(doc)}>Edit {doc.kind}</button>{doc.kind !== 'theme' && <button onClick={() => guard(() => duplicate(doc))}>Duplicate</button>}{doc.published && <a className="btn" href={doc.kind === 'theme' ? '/' : doc.slug} target="_blank" rel="noreferrer">View live</a>}</>}
  </div></article>)}
  </>;
}
