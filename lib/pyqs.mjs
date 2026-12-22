/** PYQ navigation only: question content and scoring remain in the existing API. */
export const PYQ_CATEGORIES = Object.freeze([
  { id: 'ugc-net', label: 'UGC NET PYQs', description: 'National Eligibility Test' },
  { id: 'wbset', label: 'WBSET PYQs', description: 'West Bengal SET' },
  { id: 'jkset', label: 'JKSET PYQs', description: 'Jammu & Kashmir SET' },
  { id: 'kerala-set', label: 'Kerala SET PYQs', description: 'Kerala SET' },
  { id: 'other', label: 'Other PYQs', description: 'More examinations' },
  { id: 'all', label: 'All PYQs', description: 'Complete published archive' },
]);
export const UGC_NET_SESSIONS = Object.freeze([
  { id: 'june-2026', label: 'June 2026', year: '2026', month: 'june',
    source: 'https://nta.ac.in/Download/ExamPaper/Paper_20261106163116.pdf' },
  { id: 'december-2026', label: 'December 2026', year: '2026', month: 'december',
    source: null },
]);
const text = value => (Array.isArray(value) ? value.join(' ') : String(value ?? ''));
const words = value => text(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function httpsSource(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : null; }
  catch { return null; }
}
export function isPublishedPyq(item) {
  return !!item && typeof item.id === 'string' && !!item.id &&
    ['mock', 'note', 'writing'].includes(item.kind) && !item.sample &&
    /^\d{4}$/.test(String(item.year ?? '')) && item.verified !== false &&
    (!item.state || item.state === 'published') && (!item.status || item.status === 'published') &&
    !!httpsSource(item.source);
}
export function pyqCategory(item) {
  const main = words([item.exam, item.category, item.series, item.title, text(item.tags)].join(' '));
  const papers = words(item.papers);
  // State-exam labels win over shared NET syllabus tags used by older resources.
  for (const content of [main, papers]) {
    if (/\b(wbset|wb set|west bengal)\b/.test(content)) return 'wbset';
    if (/\b(jkset|jk set|j k set|jammu.*kashmir)\b/.test(content)) return 'jkset';
    if (/\bkerala\b/.test(content) && /\bset\b/.test(content)) return 'kerala-set';
  }
  if (/\bupsc\b/.test(main)) return 'other';
  if (/\b(ugc net|ugcnet|net jrf)\b/.test(main) || /\b(ugc net|ugcnet|net)\b/.test(papers)) return 'ugc-net';
  return 'other';
}
export function pyqMonth(item) {
  // Explicit session metadata takes precedence; titles are a legacy fallback.
  const value = words(item.session || item.title);
  if (/\b(june|jun)\b/.test(value) || /^(2026 )?0?6$/.test(value)) return 'june';
  if (/\b(december|dec)\b/.test(value) || /^(2026 )?12$/.test(value)) return 'december';
  return '';
}
export function matchesPyqSession(item, session) {
  return !!session && pyqCategory(item) === 'ugc-net' && String(item.year) === session.year && pyqMonth(item) === session.month;
}
export function selectPyqs(items, { category = 'all', session = '', search = '', year = '', paper = '' } = {}) {
  const target = UGC_NET_SESSIONS.find(s => s.id === session);
  if (session && !target) return [];
  const q = words(search);
  return (Array.isArray(items) ? items : []).filter(isPublishedPyq).filter(item =>
    (category === 'all' || pyqCategory(item) === category) &&
    (!session || matchesPyqSession(item, target)) &&
    (!year || String(item.year) === String(year)) &&
    (!paper || (item.papers || []).includes(paper)) &&
    (!q || words([item.title, item.description, item.topics, item.category, item.series, item.year, item.session, item.shift, text(item.papers), text(item.tags)].join(' ')).includes(q))
  ).sort((a, b) => Number(b.year) - Number(a.year) || pyqMonth(b).localeCompare(pyqMonth(a)) || text(a.title).localeCompare(text(b.title)));
}
export function pyqUrl({ category = 'ugc-net', session = '', search = '', year = '', paper = '' } = {}) {
  const q = new URLSearchParams({ exam: PYQ_CATEGORIES.some(c => c.id === category) ? category : 'ugc-net' });
  if ((category === 'ugc-net' || category === 'all') && UGC_NET_SESSIONS.some(s => s.id === session)) q.set('session', session);
  if (search.trim()) q.set('q', search.trim());
  if (/^\d{4}$/.test(String(year))) q.set('year', String(year));
  if (paper) q.set('paper', paper);
  return '/pyqs?' + q.toString();
}
