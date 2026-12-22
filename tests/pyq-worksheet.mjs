import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handler} from '../lib/server.mjs';
import {JUNE_WORKSHEET_KEY as KEY,JUNE_QUESTION_COUNT as COUNT,normaliseWorksheet,worksheetSummary,worksheetExport} from '../lib/pyq-worksheet.mjs';
test('Worksheet accepts only valid numbered answers and review flags',()=>{
  const input={cursor:151,answers:{0:1,1:4,2:5,3:'2',150:1,151:2},flagged:{1:true,2:'true',151:true},submittedAt:-1};
  const before=JSON.stringify(input),state=normaliseWorksheet(input);
  assert.equal(COUNT,150);assert.deepEqual(state.answers,{1:4,150:1});assert.deepEqual(state.flagged,{1:true});assert.equal(state.cursor,1);assert.equal(state.submittedAt,null);assert.equal(JSON.stringify(input),before);
  for(const value of [null,undefined,[],{},'bad'])assert.equal(worksheetSummary(value).answered,0);
});
test('Worksheet progress and exports never fabricate marks or correct answers',()=>{
  const input={answers:{1:2,51:3,150:1},flagged:{51:true},cursor:51,submittedAt:Date.now()};
  assert.deepEqual(worksheetSummary(input),{answered:3,remaining:147,flagged:1,total:150});
  const out=worksheetExport(input);assert.match(out.grading,/Ungraded/);assert.equal(out.answers[51],3);assert.equal('score' in out,false);assert.equal('correctAnswers' in out,false);assert.match(out.source,/^https:\/\/nta\.ac\.in\//);
});
test('Worksheet responses persist on the existing backend and remain account-private',async()=>{
  const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'));
  const env={ACADEMY_OWNER_EMAIL:'owner@example.test',DB:{prepare(sql){return {bind(...values){const q=db.prepare(sql);return {first:()=>q.get(...values),all:()=>({results:q.all(...values)}),run:()=>({meta:{changes:q.run(...values).changes}})};}};},batch(ops){db.exec('BEGIN');try{const out=ops.map(x=>x.run());db.exec('COMMIT');return out;}catch(error){db.exec('ROLLBACK');throw error;}}}};
  async function call(user,op,data={}){const r=await handler(new Request('https://academy.test/api?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Academy':'1','Origin':'https://academy.test','oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'},body:JSON.stringify(data)}),env);const body=await r.json();assert.equal(r.status,200,JSON.stringify(body));return body;}
  await call('alice','init');await call('bob','init');
  const value=normaliseWorksheet({answers:{1:4,51:2},flagged:{51:true},cursor:51});await call('alice','remember',{id:KEY,value});
  const reloaded=await call('alice','init');assert.deepEqual(reloaded.saved[KEY],value);assert.equal((await call('bob','init')).saved[KEY],undefined);
  await call('alice','remember',{id:KEY,value:normaliseWorksheet({})});assert.equal(worksheetSummary((await call('alice','init')).saved[KEY]).answered,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM attempts').get().n,0,'Ungraded worksheet must not create a scored examination record');db.close();
});
test('June worksheet integration leaves December separate and keeps real quiz links',()=>{
  const ui=fs.readFileSync('app/pyqs.jsx','utf8');assert(ui.includes("session?.id === 'june-2026' && query.get('mode') === 'worksheet'"));assert(ui.includes('Start June practice sheet'));assert(ui.includes('to={href(x)}'));
  const sheet=fs.readFileSync('app/pyq-worksheet.jsx','utf8');assert(sheet.includes("api('remember'"));assert(sheet.includes('No score or correctness judgement'));assert(!sheet.includes('localStorage'));
});
