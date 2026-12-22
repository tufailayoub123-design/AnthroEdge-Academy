"use client";
import React, { useEffect, useRef, useState } from 'react';
import { api, useApp, useLoad, Load, Sheet } from './shared';
import { Field, clone, displayTime, parseTime, newBlock } from './cms-controls';
import { CmsBlock, blockStyle } from './cms-public';
import { BlockSettings, ThemeEditor, CourseEditor } from './cms-forms';
import { MediaPicker } from './cms-management';
import { blockTypes } from '../lib/cms-schema.mjs';

export default function DocumentEditor({ original, legacy, close }) {
  const { cms, me, guard, notify, refresh } = useApp();
  const [saved, setSaved] = useState(original);
  const [data, setData] = useState(clone(original.draft));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(original.draft.value.blocks?.[0]?.id);
  const [history, setHistory] = useState(false);
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState('Desktop');
  const [media, setMedia] = useState(null);
  const [schedule, setSchedule] = useState('');
  const [autosave, setAutosave] = useState(true);
  const current = useRef(data), server = useRef(saved), working = useRef(false), past = useRef([]), future = useRef([]), mounted = useRef(true);
  const canPublish = me.role === 'owner' || cms?.permissions?.includes('publish') && !cms?.approval;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  function change(next, record = true) {
    if (record) { past.current.push(clone(current.current)); if (past.current.length > 50) past.current.shift(); future.current = []; }
    current.current = next; setData(next); setDirty(JSON.stringify(next) !== JSON.stringify(server.current.draft)); setError('');
  }
  function undo() { if (!past.current.length) return; future.current.push(clone(current.current)); change(past.current.pop(), false); }
  function redo() { if (!future.current.length) return; past.current.push(clone(current.current)); change(future.current.pop(), false); }
  async function save() {
    if (working.current) return null;
    const snapshot = clone(current.current);
    if (JSON.stringify(snapshot) === JSON.stringify(server.current.draft)) return server.current;
    working.current = true; setBusy(true); setError('');
    try {
      const row = await api('cms-save', { id: saved.id, kind: saved.kind, revision: server.current.revision, data: snapshot });
      server.current = row;
      if (mounted.current) { setSaved(row); setDirty(JSON.stringify(current.current) !== JSON.stringify(snapshot)); }
      return row;
    } catch (failure) { if (mounted.current) setError(failure.message); return null; }
    finally { working.current = false; if (mounted.current) setBusy(false); }
  }
  useEffect(() => {
    if (!dirty || !autosave || busy || error) return;
    const timer = setTimeout(save, 1400); return () => clearTimeout(timer);
  }, [data, dirty, autosave, busy, error]);
  useEffect(() => {
    function before(event) { if (dirty) { event.preventDefault(); event.returnValue = ''; } }
    addEventListener('beforeunload', before); return () => removeEventListener('beforeunload', before);
  }, [dirty]);
  async function action(name, extra = {}) {
    const row = await save(); if (!row) return;
    if (JSON.stringify(current.current) !== JSON.stringify(row.draft)) throw Error('The draft changed while saving. Save again before publishing.');
    setBusy(true); working.current = true;
    try {
      await api(name, { id: row.id, revision: row.revision, ...extra });
      notify(name === 'cms-publish' ? 'Published successfully' : name === 'cms-submit' ? 'Submitted for owner approval' : 'Saved');
      await refresh();
      const next = (await api('cms-list')).documents.find(item => item.id === row.id);
      if (next) { server.current = next; setSaved(next); }
      if (name === 'cms-trash') close();
    } finally { working.current = false; if (mounted.current) setBusy(false); }
  }
  const value = data.value;
  const block = value.blocks?.find(item => item.id === selected);
  const setValue = (key, next) => change({ ...current.current, value: { ...current.current.value, [key]: next } });
  const patchBlock = (id, patch) => setValue('blocks', current.current.value.blocks.map(item => item.id === id ? { ...item, ...patch } : item));
  function move(id, offset) {
    const next = [...current.current.value.blocks], i = next.findIndex(item => item.id === id), j = i + offset;
    if (i < 0 || j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]]; setValue('blocks', next);
  }
  function drop(event, target) {
    event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (id === target) return;
    const next = [...current.current.value.blocks], index = next.findIndex(item => item.id === id);
    if (index < 0) return;
    const [item] = next.splice(index, 1); next.splice(next.findIndex(item => item.id === target), 0, item); setValue('blocks', next);
  }
  async function restore(version) {
    if (working.current) return;
    if (dirty && !window.confirm('Replace unsaved edits with this older version?')) return;
    const row = await api('cms-restore-version', { id: saved.id, revision: server.current.revision, version });
    server.current = row; setSaved(row); current.current = clone(row.draft); setData(current.current); setDirty(false); past.current = []; future.current = []; setHistory(false); setError(''); notify('Restored as a new draft. Publish when ready.');
  }
  const previewUrl = (saved.kind === 'theme' ? '/' : data.slug) + (saved.kind === 'course' ? '?coursePreview=1' : '?sitePreview=1');
  return <>
    <div className="cms-toolbar card stack"><div className="row">
      <button disabled={busy} onClick={() => guard(async () => { if (await save()) close(); })}>Back to content</button>
      <button disabled={!past.current.length || busy} onClick={undo}>Undo</button><button disabled={!future.current.length || busy} onClick={redo}>Redo</button>
      <button disabled={busy} onClick={save}>Save Draft</button><button disabled={busy} onClick={() => guard(async () => { if (await save()) setPreview(true); })}>Preview</button><button disabled={busy} onClick={() => setHistory(true)}>Version History</button>
      {canPublish ? <button className="primary" disabled={busy} onClick={() => guard(() => action('cms-publish'))}>Publish</button> : <button className="primary" disabled={busy} onClick={() => guard(() => action('cms-submit'))}>Submit for owner approval</button>}
    </div><div className="between"><label><input type="checkbox" checked={autosave} onChange={event => setAutosave(event.target.checked)} />Autosave</label><span role="status">{busy ? 'Saving...' : dirty ? 'Unsaved changes' : 'Saved draft v' + saved.revision}{saved.published ? ' | Live v' + saved.published_revision : ''}</span></div>
    {error && <div className="cms-error" role="alert">{error} Your unsaved text is still in this editor. Save a copy before reloading.</div>}</div>
    <div className="card cms-fields"><Field label="Page or item title" value={data.title} on={title => change({ ...current.current, title })} />{saved.kind !== 'theme' && <Field label="Permanent page URL" value={data.slug} on={slug => change({ ...current.current, slug })} disabled={!!saved.published || !!saved.scheduled} />}</div>
    {saved.kind === 'theme' ? <ThemeEditor value={value} set={setValue} media={setMedia} /> : saved.kind === 'course' ? <CourseEditor value={value} set={setValue} media={setMedia} /> : <>
      <Field label="SEO description" value={value.description || ''} type="textarea" on={description => setValue('description', description)} />
      <div className="cms-builder"><div className="cms-canvas stack" aria-label="Visual page editor">{value.blocks.map((item, i) => <section key={item.id} className={'cms-edit-block ' + (selected === item.id ? 'selected' : '') + (item.hidden ? ' cms-hidden' : '')} onClick={() => setSelected(item.id)} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, item.id)}>
        <div className="cms-block-tools"><span draggable onDragStart={event => event.dataTransfer.setData('text/plain', item.id)} title="Drag section">Move {i + 1}: {item.type}</span><button aria-label={'Move section ' + (i + 1) + ' up'} disabled={i === 0} onClick={() => move(item.id, -1)}>Up</button><button aria-label={'Move section ' + (i + 1) + ' down'} disabled={i === value.blocks.length - 1} onClick={() => move(item.id, 1)}>Down</button><button onClick={() => patchBlock(item.id, { hidden: !item.hidden })}>{item.hidden ? 'Show' : 'Hide'}</button>
          <button onClick={() => { if (item.type === 'legacy-home') { notify('The original homepage can only appear once.'); return; } const copy = { ...clone(item), id: crypto.randomUUID() }, next = [...current.current.value.blocks]; next.splice(i + 1, 0, copy); setValue('blocks', next); setSelected(copy.id); }}>Duplicate</button>
          <button onClick={() => { if (window.confirm('Remove this section from the draft? Undo will recover it.')) setValue('blocks', current.current.value.blocks.filter(next => next.id !== item.id)); }}>Delete</button>
        </div><div style={blockStyle(item)}><CmsBlock block={item} document={saved.id} legacy={legacy} editing onText={text => patchBlock(item.id, item.type === 'button' ? { label: text } : { text })} /></div>
      </section>)}<label>Add a section<select aria-label="Add a section" value="" onChange={event => { const next = newBlock(event.target.value); setValue('blocks', [...current.current.value.blocks, next]); setSelected(next.id); }}><option value="">Choose section type</option>{blockTypes.filter(type => type !== 'legacy-home').map(type => <option key={type}>{type}</option>)}</select></label></div>
      <aside className="cms-inspector card stack"><h3>Section settings</h3>{block ? <BlockSettings block={block} patch={patch => patchBlock(block.id, patch)} pick={() => setMedia({ target: 'block', id: block.id })} /> : <p>Select a section to customise it.</p>}</aside></div>
    </>}
    {canPublish && <details className="card"><summary>Publication, scheduling and recovery</summary><div className="stack"><Field label="Schedule publication (IST)" type="datetime-local" value={schedule} on={setSchedule} /><button disabled={busy || !schedule} onClick={() => guard(() => action('cms-schedule', { due: parseTime(schedule) }))}>Schedule saved version</button>{saved.due && <p>Version {saved.scheduled_revision} is scheduled for {displayTime(saved.due)}. It becomes public on the first website request at or after this time.</p>}<button disabled={busy} onClick={() => guard(() => action('cms-unpublish'))}>Unpublish and cancel schedule</button><button disabled={busy} onClick={() => { if (window.confirm('Move this item to the recycle bin? It will no longer be published.')) guard(() => action('cms-trash')); }}>Move to recycle bin</button></div></details>}
    {history && <Versions id={saved.id} restore={restore} close={() => setHistory(false)} />}
    {preview && <Sheet title="Preview saved drafts" close={() => setPreview(false)}><div className="row">{['Desktop', 'Tablet', 'Mobile'].map(name => <button key={name} className={device === name ? 'primary' : ''} onClick={() => setDevice(name)}>{name}</button>)}<a className="btn" target="_blank" rel="noreferrer" href={previewUrl}>Open full website preview</a></div><p>This private preview uses your editor permissions and only includes saved drafts.</p><div className="cms-preview-scroll"><iframe key={saved.revision + device} title={device + ' website preview'} src={previewUrl} style={{ width: { Desktop: 1100, Tablet: 768, Mobile: 390 }[device], height: 700, border: 0 }} /></div></Sheet>}
    {media && <MediaPicker close={() => setMedia(null)} select={file => { if (media.target === 'block') patchBlock(media.id, { file }); else setValue(media.target, file); setMedia(null); }} />}
  </>;
}
function Versions({ id, restore, close }) {
  const { guard } = useApp(); const [data, , error] = useLoad('cms-history', { id });
  return <Sheet title="Version history" close={close}>{!data ? <Load error={error} /> : data.versions.map(version => <div className="card between" key={version.revision}><span>Version {version.revision} | {displayTime(version.created)}</span><button onClick={() => guard(() => restore(version.revision))}>Restore as draft</button></div>)}</Sheet>;
}
