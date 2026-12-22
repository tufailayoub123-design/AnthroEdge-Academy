"use client";
import React from 'react';
export const clone = value => JSON.parse(JSON.stringify(value));
export const displayTime = value => value ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Not set';
export const inputTime = value => value ? new Date(value + 19800000).toISOString().slice(0, 16) : '';
export const parseTime = value => value ? Date.parse(value + ':00+05:30') : 0;
export function Field({ label, value, on, type = 'text', min, max, disabled = false }) {
  return <label>{label}{type === 'textarea' ? <textarea rows={4} value={value || ''} disabled={disabled} onChange={event => on(event.target.value)} /> : <input type={type} value={value ?? ''} min={min} max={max} disabled={disabled} onChange={event => on(type === 'number' ? Number(event.target.value) : event.target.value)} />}</label>;
}
export function newBlock(type) {
  return { id: crypto.randomUUID(), type, hidden: false, style: { padding: 24, margin: 0 }, ...({
    heading: { text: 'New heading', level: 2, style: { padding: 24, fontSize: 36 } },
    text: { text: 'Click here to write your content.' },
    callout: { text: 'Key information' },
    button: { label: 'Explore notes', url: '/notes' },
    image: { alt: '', file: '' },
    table: { rows: [['Heading', 'Heading'], ['Text', 'Text']] },
    video: { url: '', text: 'Educational video' },
    resources: { kind: 'all', limit: 6 },
    'legacy-home': { style: {} },
  }[type] || {}) };
}
export function newDocument(kind, settings) {
  const key = crypto.randomUUID().slice(0, 8);
  if (kind === 'theme') return { title: 'Website appearance', slug: 'site', value: Object.fromEntries(['brand', 'subbrand', 'title', 'subtitle', 'menu', 'announcement', 'footer', 'faq', 'sections'].map(k => [k, settings[k] || ''])) };
  if (kind === 'course') return { title: 'New course', slug: '/courses/new-' + key, value: { description: '', access: 'Free', price: 0, units: [] } };
  return { title: 'New page', slug: '/new-page-' + key, value: { description: '', blocks: [newBlock('heading')] } };
}
