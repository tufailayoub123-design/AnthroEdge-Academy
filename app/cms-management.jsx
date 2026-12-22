"use client";
import React, { useState } from 'react';
import { api, useApp, useLoad, Load, Sheet, Upload, saveAs } from './shared';
import { CmsImage } from './cms-public';
import { Field, displayTime, inputTime, parseTime } from './cms-controls';
import { permissions, csvCell } from '../lib/cms-schema.mjs';

export function MediaPicker({ select, close }) {
  const { cms } = useApp();
  return <Sheet title="Choose an image" close={close}>{cms?.permissions?.includes('media') ? <MediaLibrary choose={select} /> : <p>Your account needs Media uploads permission to browse or upload images. Ask the owner to grant it.</p>}</Sheet>;
}
export function MediaLibrary({ choose }) {
  const { guard, notify } = useApp();
  const [tick, setTick] = useState(0);
  const [data, , error] = useLoad('cms-media', {}, tick);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('');
  const [edit, setEdit] = useState(null);
  const [trash, setTrash] = useState(false);
  const [preview, setPreview] = useState(null);
  if (!data) return <Load error={error} />;
  const files = data.files.filter(file => (!choose || file.type.startsWith('image/')) && !!file.archived === trash && (!folder || (file.folder || '') === folder) && (file.filename + ' ' + (file.folder || '')).toLowerCase().includes(search.toLowerCase()));
  async function save() {
    await api('cms-media-edit', edit);
    setEdit(null); setTick(n => n + 1); notify('File details saved');
  }
  async function previewFile(file) {
    const result = await api('cms-file', { id: file.id });
    setPreview({ ...result, name: file.filename });
  }
  return <div className="stack">
    <div className="row"><Upload label="Upload image or PDF" onDone={() => setTick(n => n + 1)} /><input aria-label="Search media" placeholder="Search files" value={search} onChange={e => setSearch(e.target.value)} /><select aria-label="Filter media folder" value={folder} onChange={e => setFolder(e.target.value)}><option value="">All folders</option>{[...new Set(data.files.map(f => f.folder).filter(Boolean))].map(name => <option key={name}>{name}</option>)}</select><label><input type="checkbox" checked={trash} onChange={e => setTrash(e.target.checked)} />Recycle bin</label></div>
    <p className="meta">{data.files.length} material files | Known size {(data.files.reduce((sum, file) => sum + (file.bytes || 0), 0) / 1048576).toFixed(2)} MB. Older uploads may not have recorded sizes. Files referenced by content or version history cannot be deleted.</p>
    <div className="grid">{files.map(file => <div className="card stack" key={file.id}>
      {file.type.startsWith('image/') && !file.archived ? <CmsImage file={file.id} alt={file.filename} /> : <strong>{file.type === 'application/pdf' ? 'PDF document' : 'Archived image'}</strong>}
      <strong>{file.filename}</strong><span className="meta">{file.folder || 'Unfiled'} | {file.bytes == null ? 'Size not recorded' : Math.ceil(file.bytes / 1024) + ' KB'}</span>
      <div className="row">{choose && !file.archived && <button onClick={() => select(file.id)}>Use this image</button>}<button onClick={() => setEdit({ id: file.id, filename: file.filename, folder: file.folder || '', archived: !!file.archived })}>Rename / organise</button>{!file.archived && <button onClick={() => guard(() => previewFile(file))}>Preview file</button>}</div>
    </div>)}</div>
    {!files.length && <p>No matching files.</p>}
    {edit && <Sheet title="File details" close={() => setEdit(null)}><Field label="Filename" value={edit.filename} on={filename => setEdit({ ...edit, filename })} /><Field label="Folder" value={edit.folder} on={folder => setEdit({ ...edit, folder })} /><label><input type="checkbox" checked={edit.archived} onChange={e => setEdit({ ...edit, archived: e.target.checked })} />Move to recycle bin</label><button onClick={() => guard(save)}>Save file details</button><p>Replace a file by uploading a new version and selecting it in the content editor. The old file remains available to version history.</p></Sheet>}
    {preview && <Sheet title={preview.name} close={() => setPreview(null)}>{preview.type.startsWith('image/') ? <img src={preview.url} alt={preview.name} style={{ maxWidth: '100%' }} /> : <iframe title={preview.name} src={preview.url} style={{ width: '100%', height: '65vh', border: 0 }} />}<a className="btn" href={preview.url} target="_blank" rel="noreferrer">Open file in a new tab</a></Sheet>}
  </div>;
}

export function EditorPermissions() {
  const { guard, notify } = useApp();
  const [tick, setTick] = useState(0);
  const [data, , error] = useLoad('cms-editors', {}, tick);
  const [edit, setEdit] = useState(null);
  if (!data) return <Load error={error} />;
  async function save() {
    const invited = !edit.id;
    await api(invited ? 'cms-invite' : 'cms-permissions', edit);
    setEdit(null); setTick(n => n + 1);
    notify(invited ? 'Invitation saved. Send the sign-in link to the editor; no email was sent.' : 'Permissions saved');
  }
  return <div className="stack"><button className="primary" onClick={() => setEdit({ email: '', permissions: [], approval: true })}>Invite editor by email</button>
    <p>Invitations expire after seven days and must match the verified sign-in email. This installation does not send invitation emails. Send the academy sign-in link to the invited person yourself.</p>
    {data.invitations.map(invite => <div className="card between" key={invite.email}><span>{invite.email} | Expires {displayTime(invite.expires)}</span><button onClick={() => guard(async () => { await api('cms-cancel-invite', { email: invite.email }); setTick(n => n + 1); })}>Cancel invitation</button></div>)}
    {data.people.map(person => <div className="card between" key={person.id}><div><strong>{person.name}</strong><p>{person.email} | {person.role}{person.active ? '' : ' | Disabled'}</p></div><button onClick={() => setEdit({ id: person.id, email: person.email, permissions: person.permissions ? JSON.parse(person.permissions) : [], approval: person.approval !== 0, disabled: !person.active })}>Permissions</button></div>)}
    {edit && <Sheet title="Editor permissions" close={() => setEdit(null)}>
      {edit.id ? <strong>{edit.email}</strong> : <Field label="Invited email" type="email" value={edit.email} on={email => setEdit({ ...edit, email })} />}
      {permissions.map(permission => <label key={permission}><input type="checkbox" checked={edit.permissions.includes(permission)} onChange={e => setEdit({ ...edit, permissions: e.target.checked ? [...edit.permissions, permission] : edit.permissions.filter(p => p !== permission) })} />{({ design: 'Website design', notes: 'Study notes', courses: 'Course management', mocks: 'Mock tests', questions: 'Question banks', media: 'Media uploads', publish: 'Content publishing' })[permission]}</label>)}
      <label><input type="checkbox" checked={edit.approval} onChange={e => setEdit({ ...edit, approval: e.target.checked })} />Require owner approval before publication</label>
      {edit.id && <><label><input type="checkbox" checked={!!edit.revoke} onChange={e => setEdit({ ...edit, revoke: e.target.checked })} />Revoke editor role and return to student</label><label><input type="checkbox" checked={!!edit.disabled} onChange={e => setEdit({ ...edit, disabled: e.target.checked })} />Disable account</label></>}
      <button className="primary" onClick={() => guard(save)}>Save permissions</button>
    </Sheet>}
  </div>;
}

export function Students() {
  const { guard, notify } = useApp();
  const [tick, setTick] = useState(0);
  const [data, , error] = useLoad('cms-students', {}, tick);
  const [docs] = useLoad('cms-list', {}, tick);
  const [resources] = useLoad('cms-resource-options', {}, tick);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [grant, setGrant] = useState(null);
  if (!data) return <Load error={error} />;
  const rows = data.people.filter(person => (person.name + ' ' + person.email).toLowerCase().includes(search.toLowerCase()));
  function csv(name, rows, columns) {
    saveAs(name, [columns, ...rows.map(row => columns.map(key => row[key] ?? ''))].map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  }
  async function saveAccess() {
    await api('cms-enrol', { ...grant, expires: parseTime(grant.until) });
    setGrant(null); setTick(n => n + 1); notify('Student access updated');
  }
  const itemTitle = id => docs?.documents.find(x => x.id === id)?.title || resources?.resources.find(x => x.id === id)?.title || id;
  return <div className="stack"><div className="row"><input aria-label="Search students" placeholder="Find a student" value={search} onChange={e => setSearch(e.target.value)} /><button onClick={() => csv('academy-students.csv', data.people, ['id', 'name', 'email', 'role', 'joined', 'active'])}>Export students CSV</button><button onClick={() => csv('academy-attempts.csv', data.attempts, ['id', 'uid', 'resource', 'started', 'finished', 'score'])}>Export results CSV</button></div>
    <p className="meta">Attempts, payment records and progress views include the most recent 5,000 rows. Use a full backup for older history. Guest attempts retain private session IDs; guest display names are not currently collected.</p>
    {rows.map(person => <button className="card between" key={person.id} onClick={() => setSelected(person)}><span>{person.name} | {person.email}</span><span>{data.attempts.filter(a => a.uid === person.id).length} attempts</span></button>)}
    <details className="card"><summary>Guest attempts</summary>{data.attempts.filter(a => a.uid.startsWith('g:')).map(attempt => <p key={attempt.id}>{attempt.uid.slice(0, 12)} | {displayTime(attempt.started)} | {attempt.finished ? 'Submitted' : 'In progress'}</p>)}</details>
    {selected && <Sheet title={selected.name + ' | Learning records'} close={() => setSelected(null)}><p>{selected.email}</p>{selected.role !== 'owner' && <button onClick={() => setGrant({ uid: selected.id, product: '', until: inputTime(Date.now() + 30 * 86400000), revoked: false })}>Grant course or resource access</button>}
      <h3>Access grants</h3>{data.enrolments.filter(row => row.uid === selected.id).map(row => <div className="card between" key={row.product}><span>{itemTitle(row.product)} | {row.revoked ? 'Revoked' : displayTime(row.expires)}</span><button onClick={() => setGrant({ ...row, until: inputTime(row.expires), revoked: !!row.revoked })}>Edit access</button></div>)}
      <h3>Test attempts</h3>{data.attempts.filter(row => row.uid === selected.id).map(attempt => { const score = attempt.score ? JSON.parse(attempt.score) : null; return <p key={attempt.id}>{itemTitle(attempt.resource)} | {displayTime(attempt.started)} | {score ? score.marks + '/' + score.total + ' | ' + score.accuracy + '% accuracy' : 'In progress'}</p>; })}
      <h3>Payment history</h3>{data.orders.filter(row => row.uid === selected.id).map(order => <p key={order.id}>{itemTitle(order.product)} | INR {(order.amount / 100).toFixed(2)} | {order.state}</p>)}
      <h3>Saved learning progress</h3>{data.progress.filter(row => row.uid === selected.id).map(row => <p key={row.k}>{row.k} | {displayTime(row.changed)}</p>)}
    </Sheet>}
    {grant && <Sheet title="Student access" close={() => setGrant(null)}><label>Course or resource<select aria-label="Course or resource" value={grant.product} onChange={e => setGrant({ ...grant, product: e.target.value })}><option value="">Choose an item</option>{docs?.documents.filter(doc => doc.kind === 'course').map(doc => <option key={doc.id} value={doc.id}>Course: {doc.title}</option>)}{resources?.resources.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><Field label="Access expiry (IST)" type="datetime-local" value={grant.until} on={until => setGrant({ ...grant, until })} /><label><input type="checkbox" checked={grant.revoked} onChange={e => setGrant({ ...grant, revoked: e.target.checked })} />Revoke this access grant</label><button onClick={() => guard(saveAccess)}>Save access</button></Sheet>}
  </div>;
}
