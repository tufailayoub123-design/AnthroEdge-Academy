import { need } from './engine.mjs';
export const permissions = ['design','notes','courses','mocks','questions','media','publish'];
export const blockTypes = ['heading','text','callout','image','button','table','video','resources','legacy-home'];
export const fonts = ['DM Sans Variable','Source Serif 4 Variable','Arial','Georgia'];
export const cmsTables = ['cms_documents','cms_revisions','cms_permissions','cms_invites','cms_media','cms_enrolments','resource_publications','resource_schedules'];
export const scopeFor = kind => ['page','theme'].includes(kind) ? 'design' : kind === 'course' ? 'courses' : kind === 'mock' ? 'mocks' : 'notes';
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v,n=20000) => typeof v === 'string' && v.length <= n;
const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const validFile = v => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
export function safeUrl(v) {
  if (!text(v,2000) || !v || /[\u0000-\u0020\\]/.test(v)) return false;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password || ['mailto:','tel:'].includes(u.protocol); } catch { return false; }
}
export function videoUrl(v) {
  try { const u = new URL(v); return u.protocol === 'https:' && !u.port && !u.username && !u.password && (u.hostname === 'www.youtube-nocookie.com' && /^\/embed\/[A-Za-z0-9_-]{6,}$/.test(u.pathname) || u.hostname === 'player.vimeo.com' && /^\/video\/\d+$/.test(u.pathname)); } catch { return false; }
}
function style(v={}) {
  need(object(v),'Invalid section style',400);
  for (const [k,x] of Object.entries(v)) {
    if (['color','background','gradientTo'].includes(k)) need(color(x),'Use a six-digit hex colour',400);
    else if (k === 'fontFamily') need(fonts.includes(x),'Unsupported font',400);
    else if (k === 'textAlign') need(['left','center','right'].includes(x),'Invalid alignment',400);
    else if (k === 'objectPosition') need(['left','center','right','top','bottom'].includes(x),'Invalid image position',400);
    else { const limits={fontSize:[12,96],padding:[0,160],margin:[0,120],borderRadius:[0,80],width:[10,100],imageHeight:[80,1000]}; need(limits[k] && Number.isFinite(x) && x >= limits[k][0] && x <= limits[k][1],'Invalid spacing or size',400); }
  }
}
export function validateDocument(kind,d) {
  need(['page','theme','course'].includes(kind) && object(d),'Invalid content type',400);
  const {title,slug,value:v}=d;
  need(text(title,180) && title.trim() && object(v),'A title and content are required',400);
  need(new TextEncoder().encode(JSON.stringify(d)).length <= 500000,'Keep each item below 500 KB',400);
  if (kind === 'theme') {
    need(slug === 'site','Invalid theme identifier',400);
    for (const [k,x] of Object.entries(v)) {
      if (['brand','subbrand','title','subtitle','announcement','footer','faq','sections','contact'].includes(k)) need(text(x),'Invalid theme text',400);
      else if (k === 'menu') need(text(x,8000) && x.split('\n').filter(Boolean).every(line => { const [label,path]=line.split('|'); return label?.trim() && path && /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(path); }),'Use Label|path on each navigation line',400);
      else if (['primary','background','foreground','card'].includes(k)) need(color(x),'Invalid colour',400);
      else if (k === 'font') need(fonts.includes(x),'Unsupported font',400);
      else if (k === 'radius') need(Number.isFinite(x) && x >= 0 && x <= 40,'Invalid corner radius',400);
      else if (['logo','favicon'].includes(k)) need(!x || validFile(x),'Choose an uploaded image',400);
      else if (k === 'social') need(Array.isArray(x) && x.length <= 10 && x.every(l => object(l) && text(l.label,60) && safeUrl(l.url)),'Invalid social link',400);
      else need(false,'Unsupported theme field: '+k,400);
    }
    return d;
  }
  need(text(slug,150) && (slug === '/' || /^\/[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(slug)),'Use a URL such as /about-anthropology',400);
  need(!/^\/(admin|api|preview|signin-with-chatgpt|signout-with-chatgpt|dashboard|test|attempt|read|task|write|net|upsc|notes|mocks|pyqs|search|topic|contact)(\/|$)/.test(slug),'This URL belongs to an existing website feature',400);
  if (kind === 'course') {
    need(/^\/courses\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && text(v.description) && Array.isArray(v.units) && v.units.length <= 100,'Use /courses/course-name and add a description and units',400);
    need(['Free','Members','Paid'].includes(v.access) && Number.isInteger(v.price) && v.price >= 0 && v.price <= 100000 && (v.access !== 'Paid' || v.price > 0),'Invalid INR price',400);
    need(!v.cover || validFile(v.cover),'Invalid thumbnail',400);
    need(!v.expires || Number.isSafeInteger(v.expires) && v.expires > 0,'Invalid course expiry',400);
    for (const u of v.units) {
      need(object(u) && text(u.title,200) && Array.isArray(u.chapters) && u.chapters.length <= 100,'Invalid unit',400);
      for (const ch of u.chapters) need(object(ch) && text(ch.title,200) && Array.isArray(ch.resources) && ch.resources.length <= 100 && ch.resources.every(r => typeof r === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(r)) && typeof ch.locked === 'boolean','Invalid chapter or resource',400);
    }
    return d;
  }
  need(!slug.startsWith('/courses'),'Course URLs are reserved',400);
  need(text(v.description || '',500) && Array.isArray(v.blocks) && v.blocks.length <= 100,'Add up to 100 sections',400);
  const ids=new Set(); let legacy=0;
  for (const b of v.blocks) {
    need(object(b) && typeof b.id === 'string' && /^[a-zA-Z0-9_-]{1,60}$/.test(b.id) && !ids.has(b.id) && blockTypes.includes(b.type),'Invalid or repeated section',400); ids.add(b.id);
    need(b.hidden === undefined || typeof b.hidden === 'boolean','Invalid visibility',400); style(b.style);
    for (const k of ['text','alt','label']) need(b[k] === undefined || text(b[k]),'Invalid text',400);
    if (b.type === 'image') need(!b.file || validFile(b.file),'Select an image from the library',400);
    if (b.type === 'button') need(safeUrl(b.url),'Use a relative path, HTTPS, mailto or tel link',400);
    if (b.type === 'video') need(!b.url || videoUrl(b.url),'Use a YouTube privacy-enhanced or Vimeo embed URL',400);
    if (b.type === 'table') need(Array.isArray(b.rows) && b.rows.length <= 100 && b.rows.every(r => Array.isArray(r) && r.length <= 12 && r.every(c => text(c,3000))),'Invalid table',400);
    if (b.type === 'heading') need([1,2,3,4].includes(b.level),'Invalid heading',400);
    if (b.type === 'resources') need(['all','note','mock','writing'].includes(b.kind) && Number.isInteger(b.limit) && b.limit > 0 && b.limit <= 40,'Invalid resource grid',400);
    if (b.type === 'legacy-home') need(slug === '/' && ++legacy === 1,'The original homepage can appear once, on / only',400);
  }
  return d;
}
export function referencedFiles(d) { const v=d?.value || {}; return [...new Set([v.logo,v.favicon,v.cover,...(v.blocks || []).map(b => b.file)].filter(Boolean))]; }
export function csvCell(value) { let s=String(value ?? ''); if (/^[\s]*[=+@-]/.test(s)) s="'"+s; return '"'+s.replaceAll('"','""')+'"'; }
