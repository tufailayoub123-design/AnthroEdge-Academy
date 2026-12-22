"use client";
import React, { useEffect, useState } from 'react';
import { api, useApp, useLoad, Load, Link, Tiles } from './shared';

export function CmsImage({ file, document, alt = '', className = '', style }) {
  const [tick, setTick] = useState(0);
  const [data, , error] = useLoad('cms-file', { id: file, document }, tick);
  useEffect(() => {
    const timer = setInterval(() => setTick(n => n + 1), 240000);
    return () => clearInterval(timer);
  }, [file, document]);
  return data ? <img src={data.url} alt={alt} className={className} style={style} /> : <span className="meta" role="status">{error || 'Loading image...'}</span>;
}

export function blockStyle(block) {
  const { gradientTo, width, imageHeight, objectPosition, ...rest } = block.style || {};
  return {
    ...rest,
    width: width ? width + '%' : undefined,
    ...(gradientTo ? { background: 'linear-gradient(135deg,' + (rest.background || '#ffffff') + ',' + gradientTo + ')' } : {}),
  };
}

export function CmsBlock({ block: b, document, legacy, editing = false, onText }) {
  const { items = [] } = useApp();
  const editable = editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: e => onText?.(e.currentTarget.textContent) } : {};
  if (b.type === 'legacy-home') return editing ? <div className="cms-original"><strong>Original academy homepage</strong><p>Your existing homepage and learning features are preserved here. Edit its hero text and navigation in Website Appearance. Preview the page to see the full layout.</p></div> : legacy;
  if (b.type === 'heading') {
    const Heading = 'h' + (b.level || 2);
    return <Heading style={{ fontSize: 'inherit', fontFamily: 'inherit', color: 'inherit' }} {...editable}>{b.text}</Heading>;
  }
  if (b.type === 'text') return <div className="cms-text" {...editable}>{b.text}</div>;
  if (b.type === 'callout') return <aside className="cms-callout" {...editable}>{b.text}</aside>;
  if (b.type === 'image') return b.file ? <CmsImage file={b.file} document={document} alt={b.alt} style={{ maxWidth: '100%', width: '100%', height: b.style?.imageHeight || 'auto', objectFit: 'cover', objectPosition: b.style?.objectPosition || 'center' }} /> : <p>Select an image in section settings.</p>;
  if (b.type === 'button') return editing ? <span className="btn primary" {...editable}>{b.label || 'Button'}</span> : <a className="btn primary" href={b.url}>{b.label}</a>;
  if (b.type === 'table') return <div className="overflow"><table><tbody>{(b.rows || []).map((row, i) => <tr key={i}>{row.map((cell, j) => i ? <td key={j}>{cell}</td> : <th key={j} scope="col">{cell}</th>)}</tr>)}</tbody></table></div>;
  if (b.type === 'video') return b.url ? <iframe className="cms-video" title={b.text || 'Educational video'} src={b.url} loading="lazy" allow="fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /> : <p>Add an educational video embed URL in section settings.</p>;
  if (b.type === 'resources') return <Tiles items={items.filter(x => b.kind === 'all' || x.kind === b.kind).slice(0, b.limit || 6)} />;
  return null;
}

export function CmsPage({ path, fallback = null, legacy }) {
  const { query } = useApp();
  const preview = query.get('sitePreview') === '1' || query.get('coursePreview') === '1';
  const [data, , error] = useLoad('cms-page', { path, preview, kind: path.startsWith('/courses/') ? 'course' : 'page' });
  const doc = data?.document;
  useEffect(() => {
    if (!doc) return;
    document.title = doc.title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    meta.content = doc.value.description || '';
  }, [doc]);
  if (error) return <Load error={error} />;
  if (!data) return <Load />;
  if (!doc) return fallback;
  if (doc.kind === 'course') return <article className="stack">
    {preview && <div className="banner">Private course draft preview. This view uses your staff permissions.</div>}
    <h1>{doc.title}</h1><p>{doc.value.description}</p>
    {doc.value.cover && <CmsImage file={doc.value.cover} document={doc.id} alt={doc.title} className="cms-course-cover" />}
    <p>{doc.value.access}{doc.value.access === 'Paid' ? ' | INR ' + doc.value.price : ''}</p>
    {!data.enrolled && <p>Contact the academy for enrolment. Live checkout is not enabled.</p>}
    {doc.value.units.map((unit, i) => <section className="card stack" key={i}><h2>{unit.title}</h2>{unit.chapters.map((chapter, j) => <div key={j}><h3>{chapter.title}{chapter.locked ? ' (locked)' : ''}</h3><div className="row">{chapter.resources.map(id => <CourseResource id={id} key={id} />)}</div></div>)}</section>)}
  </article>;
  return <div className="cms-published">
    {preview && <div className="banner">Private preview of saved drafts. Students still see published content.</div>}
    {doc.value.blocks.filter(b => !b.hidden).map(b => <section key={b.id} className={b.type === 'legacy-home' ? '' : 'cms-block'} style={blockStyle(b)}><CmsBlock block={b} document={doc.id} legacy={legacy} /></section>)}
  </div>;
}

function CourseResource({ id }) {
  const { items } = useApp();
  const item = items.find(x => x.id === id);
  return item ? <Link className="btn" to={'/' + ({ note: 'read', mock: 'test', writing: 'task' }[item.kind]) + '/' + id}>{item.title}</Link> : <p className="meta">This resource is not currently published.</p>;
}

export function CmsCourses() {
  const [data, , error] = useLoad('cms-courses', {});
  if (!data) return <Load error={error} />;
  return <div className="stack"><h1>Courses</h1>{!data.courses.length && <p>No courses are published yet.</p>}<div className="grid">{data.courses.map(doc => <Link className="card" to={doc.slug} key={doc.id}>{doc.cover && <CmsImage file={doc.cover} document={doc.id} alt={doc.title} className="cms-course-cover" />}<h2>{doc.title}</h2><p>{doc.description}</p><span>{doc.access}{doc.access === 'Paid' ? ' | INR ' + doc.price : ''}</span></Link>)}</div></div>;
}

export function CmsFavicon() {
  const { cms } = useApp();
  useEffect(() => {
    let stopped = false;
    async function load() {
      let link = document.querySelector('link[rel="icon"]');
      if (!cms?.theme?.favicon) { if (link) link.href = '/favicon.svg'; return; }
      try {
        const file = await api('cms-file', { id: cms.theme.favicon, document: cms.themeId });
        if (stopped) return;
        if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
        link.href = file.url;
      } catch { /* The original favicon remains when a replacement is unavailable. */ }
    }
    load(); const timer = setInterval(load, 240000);
    return () => { stopped = true; clearInterval(timer); };
  }, [cms?.theme?.favicon, cms?.themeId]);
  return null;
}
