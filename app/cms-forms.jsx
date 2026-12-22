"use client";
import React from 'react';
import { useLoad, Load, Select } from './shared';
import { Field, inputTime, parseTime } from './cms-controls';
import { fonts } from '../lib/cms-schema.mjs';

export function BlockSettings({ block: b, patch, pick }) {
  const style = b.style || {};
  const setStyle = (key, value) => patch({ style: { ...style, [key]: value } });
  return <>
    {['heading', 'text', 'callout'].includes(b.type) && <Field label="Section text" type="textarea" value={b.text} on={text => patch({ text })} />}
    {b.type === 'heading' && <Field label="Heading level" type="number" min={1} max={4} value={b.level} on={level => patch({ level })} />}
    {b.type === 'image' && <><button onClick={pick}>Choose or replace image</button><Field label="Image description" value={b.alt} on={alt => patch({ alt })} /><Field label="Image height (pixels)" type="number" min={80} max={1000} value={style.imageHeight || 300} on={value => setStyle('imageHeight', value)} /><label>Image position<Select values={['left', 'center', 'right', 'top', 'bottom']} value={style.objectPosition || 'center'} set={value => setStyle('objectPosition', value)} label="Image position" /></label></>}
    {b.type === 'button' && <><Field label="Button label" value={b.label} on={label => patch({ label })} /><Field label="Button link" value={b.url} on={url => patch({ url })} /></>}
    {b.type === 'video' && <Field label="YouTube privacy-enhanced or Vimeo embed URL" value={b.url} on={url => patch({ url })} />}
    {b.type === 'table' && <Field label="Table (tab-separated columns, one row per line)" type="textarea" value={(b.rows || []).map(row => row.join('\t')).join('\n')} on={text => patch({ rows: text.split('\n').map(row => row.split('\t')) })} />}
    {b.type === 'resources' && <><label>Resource type<Select values={['all', 'note', 'mock', 'writing']} value={b.kind} set={kind => patch({ kind })} label="Resource type" /></label><Field label="Number of cards" type="number" min={1} max={40} value={b.limit} on={limit => patch({ limit })} /></>}
    <label>Font<Select values={fonts} value={style.fontFamily || fonts[0]} set={value => setStyle('fontFamily', value)} label="Section font" /></label>
    <Field label="Font size" type="number" min={12} max={96} value={style.fontSize || 18} on={value => setStyle('fontSize', value)} />
    <label>Alignment<Select values={['left', 'center', 'right']} value={style.textAlign || 'left'} set={value => setStyle('textAlign', value)} label="Text alignment" /></label>
    {[['color', 'Text colour', '#112b43'], ['background', 'Background', '#fffefa'], ['gradientTo', 'Gradient end colour', '#fffefa']].map(([key, label, fallback]) => <Field key={key} label={label} type="color" value={style[key] || fallback} on={value => setStyle(key, value)} />)}
    {style.gradientTo && <button onClick={() => { const next = { ...style }; delete next.gradientTo; patch({ style: next }); }}>Remove gradient</button>}
    {[['padding', 160], ['margin', 120], ['borderRadius', 80], ['width', 100]].map(([key, max]) => <Field key={key} label={key === 'width' ? 'Width (%)' : key + ' (pixels)'} type="number" min={key === 'width' ? 10 : 0} max={max} value={style[key] ?? (key === 'width' ? 100 : 0)} on={value => setStyle(key, value)} />)}
  </>;
}

export function ThemeEditor({ value: v, set, media }) {
  return <div className="card stack"><h2>Website appearance</h2><div className="cms-fields">
    {['brand', 'subbrand', 'title', 'subtitle', 'announcement', 'footer', 'contact'].map(key => <Field key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} type={['title', 'subtitle', 'announcement', 'footer'].includes(key) ? 'textarea' : 'text'} value={v[key] || ''} on={value => set(key, value)} />)}
    {[['primary', 'Brand colour', '#087478'], ['background', 'Page background', '#faf7ef'], ['foreground', 'Text colour', '#112b43'], ['card', 'Card background', '#fffefa']].map(([key, label, fallback]) => <Field key={key} label={label} type="color" value={v[key] || fallback} on={value => set(key, value)} />)}
    <label>Global font<Select values={fonts} value={v.font || fonts[0]} set={value => set('font', value)} label="Global font" /></label><Field label="Button and card corner radius" type="number" min={0} max={40} value={v.radius ?? 14} on={value => set('radius', value)} />
    </div><div className="row"><button onClick={() => media({ target: 'logo' })}>Choose logo</button><button onClick={() => media({ target: 'favicon' })}>Choose favicon</button><button onClick={() => set('logo', '')}>Use original logo</button><button onClick={() => set('favicon', '')}>Use original favicon</button></div>
    <Field label="Navigation (one Label|path per line, without an initial slash)" type="textarea" value={v.menu} on={value => set('menu', value)} />
    <Field label="Original homepage section order (Pathways,Recent,Daily,Syllabus,FAQs)" value={v.sections} on={value => set('sections', value)} />
    <Field label="FAQs (one Question|Answer per line)" type="textarea" value={v.faq} on={value => set('faq', value)} />
    <Field label="Social links (one Label|https://address per line)" type="textarea" value={(v.social || []).map(link => link.label + '|' + link.url).join('\n')} on={value => set('social', value.split('\n').filter(Boolean).map(line => { const [label, ...parts] = line.split('|'); return { label, url: parts.join('|') }; }))} />
    <p className="meta">Save and publish this theme separately from your pages. Existing dark mode remains available; custom colours above apply to the light theme.</p>
  </div>;
}

export function CourseEditor({ value: v, set, media }) {
  const [data, , error] = useLoad('cms-resource-options', {});
  const units = v.units || [];
  const update = (index, patch) => set('units', units.map((unit, i) => i === index ? { ...unit, ...patch } : unit));
  const chapter = (i, j, patch) => update(i, { chapters: units[i].chapters.map((item, k) => j === k ? { ...item, ...patch } : item) });
  return <div className="stack"><div className="card stack"><Field label="Course description" type="textarea" value={v.description} on={value => set('description', value)} /><label>Access<Select values={['Free', 'Members', 'Paid']} value={v.access} set={value => set('access', value)} label="Course access" /></label><Field label="Price (INR)" type="number" min={0} max={100000} value={v.price} on={value => set('price', value)} /><Field label="Course expiry (IST, optional)" type="datetime-local" value={inputTime(v.expires)} on={value => set('expires', parseTime(value))} /><button onClick={() => media({ target: 'cover' })}>Choose course thumbnail</button><p className="meta">Individual resource access settings are retained. Adding a free resource to a paid course does not make that resource private. A chapter lock does not revoke independent access to its resources. Prices do not activate live checkout.</p></div>
    {units.map((unit, i) => <section className="card stack" key={i}><Field label={'Unit ' + (i + 1)} value={unit.title} on={title => update(i, { title })} /><div className="row"><button disabled={!i} onClick={() => { const next = [...units]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; set('units', next); }}>Move unit up</button><button onClick={() => set('units', units.filter((_, j) => j !== i))}>Remove unit</button><button onClick={() => update(i, { chapters: [...unit.chapters, { title: 'New chapter', resources: [], locked: false }] })}>Add chapter</button></div>
      {unit.chapters.map((item, j) => <div className="cms-chapter stack" key={j}><Field label="Chapter / subtopic" value={item.title} on={title => chapter(i, j, { title })} /><label><input type="checkbox" checked={item.locked} onChange={event => chapter(i, j, { locked: event.target.checked })} />Lock chapter in this course</label><details><summary>Select existing resources ({item.resources.length})</summary>{!data ? <Load error={error} /> : data.resources.map(resource => <label key={resource.id}><input type="checkbox" checked={item.resources.includes(resource.id)} onChange={event => chapter(i, j, { resources: event.target.checked ? [...item.resources, resource.id] : item.resources.filter(id => id !== resource.id) })} />{resource.title} ({resource.access})</label>)}</details><button onClick={() => update(i, { chapters: unit.chapters.filter((_, k) => k !== j) })}>Remove chapter</button></div>)}
    </section>)}<button onClick={() => set('units', [...units, { title: 'New unit', chapters: [] }])}>Add unit</button>
  </div>;
}
