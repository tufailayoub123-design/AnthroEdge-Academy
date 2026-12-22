import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handler} from '../lib/server.mjs';
import {base} from '../lib/defaults.mjs';
import {safeUrl,videoUrl,csvCell} from '../lib/cms-schema.mjs';

function fixture() {
  const db=new DatabaseSync(':memory:');
  for(const name of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) db.exec(fs.readFileSync('drizzle/'+name,'utf8'));
  const files=new Map();
  const env={ACADEMY_OWNER_EMAIL:'owner@example.test',DB:{
    prepare(sql){return {bind(...values){const q=db.prepare(sql);return {first:()=>q.get(...values),all:()=>({results:q.all(...values)}),run:()=>({meta:{changes:q.run(...values).changes}})};}};},
    batch(ops){db.exec('BEGIN');try{const result=ops.map(op=>op.run());db.exec('COMMIT');return result;}catch(error){db.exec('ROLLBACK');throw error;}}
  },BUCKET:{put:(key,bytes)=>files.set(key,{body:bytes}),get:key=>files.get(key),delete:key=>files.delete(key)}};
  async function call(user,op,data={},status=200,type) {
    const headers={'Content-Type':type || 'application/json','X-Academy':'1',Origin:'https://academy.test'};
    if(user!=='guest'){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=user+'@example.test';}
    const response=await handler(new Request('https://academy.test/api?op='+op,{method:'POST',headers,body:type?data:JSON.stringify(data)}),env);
    const result=await response.json();assert.equal(response.status,status,op+' '+JSON.stringify(result));return result;
  }
  return {db,call,env};
}
const begin=async()=>{const f=fixture();await f.call('owner','init');await f.call('student','init');return f;};
const page=(text='Original',slug='/test-page')=>({title:'Test page',slug,value:{description:'A test',blocks:[{id:'a',type:'heading',level:1,text,style:{}}]}});

test('Draft isolation, revision conflicts, publication, history and recycle-bin recovery',async()=>{
  const {call}=await begin();
  const doc=await call('owner','cms-save',{kind:'page',data:page()});
  assert.equal((await call('guest','cms-page',{path:'/test-page'})).document,null);
  await call('owner','cms-publish',{id:doc.id,revision:1});
  await call('owner','cms-save',{kind:'page',id:doc.id,revision:1,data:page('Draft only')});
  assert.equal((await call('guest','cms-page',{path:'/test-page'})).document.value.blocks[0].text,'Original');
  await call('owner','cms-save',{kind:'page',id:doc.id,revision:1,data:page('Stale')},409);
  await call('owner','cms-save',{kind:'page',id:doc.id,revision:2,data:page('Rename','/changed')},400);
  assert.equal((await call('owner','cms-page',{id:doc.id,preview:true})).document.value.blocks[0].text,'Draft only');
  await call('student','cms-page',{id:doc.id,preview:true},403);
  await call('owner','cms-publish',{id:doc.id,revision:2});
  const restored=await call('owner','cms-restore-version',{id:doc.id,revision:2,version:1});assert.equal(restored.revision,3);
  assert.equal((await call('guest','cms-page',{path:'/test-page'})).document.value.blocks[0].text,'Draft only');
  await call('owner','cms-publish',{id:doc.id,revision:3});
  assert.equal((await call('guest','cms-page',{path:'/test-page'})).document.value.blocks[0].text,'Original');
  await call('owner','cms-trash',{id:doc.id,revision:3});assert.equal((await call('guest','cms-page',{path:'/test-page'})).document,null);
  await call('owner','cms-recover',{id:doc.id,revision:3});assert.equal((await call('guest','cms-page',{path:'/test-page'})).document,null);
  assert.equal((await call('owner','cms-history',{id:doc.id})).versions.length,3);
});

test('Editor invitation, owner approval, privilege boundaries and revocation',async()=>{
  const {call}=await begin();
  await call('owner','cms-invite',{email:'editor@example.test',permissions:['design','publish'],approval:true});
  assert.equal((await call('editor','init')).me.role,'editor');
  const doc=await call('editor','cms-save',{kind:'page',data:page()});
  await call('editor','cms-publish',{id:doc.id,revision:1},403);
  await call('editor','cms-submit',{id:doc.id,revision:1});assert.equal((await call('owner','cms-list')).documents[0].review,'pending');
  await call('editor','cms-permissions',{id:'u:editor',permissions:['design'],approval:false},403);
  await call('editor','role',{id:'u:editor',role:'owner',active:true},403);
  for(const op of ['settings','backup','cms-students'])await call('editor',op,{},403);
  await call('owner','cms-permissions',{id:'u:owner',permissions:[],approval:true},403);
  await call('owner','cms-publish',{id:doc.id,revision:1});await call('editor','cms-trash',{id:doc.id,revision:1},403);
  await call('owner','cms-permissions',{id:'u:editor',permissions:['design','publish'],approval:false});await call('editor','cms-unpublish',{id:doc.id,revision:1});
  await call('owner','cms-permissions',{id:'u:editor',permissions:[],approval:true,revoke:true});await call('editor','cms-list',{},403);
  for(const op of ['cms-list','cms-editors','cms-students','cms-media','admin','backup'])await call('guest',op,{},403);
});

test('Existing published notes keep their live version while replacements are drafts',async()=>{
  const {call}=await begin(),value={...base('note'),title:'Live note',body:'Original body'};
  const note=await call('owner','store',{value,publish:true});
  await call('owner','store',{id:note.id,version:1,value:{...value,body:'Private draft'}});
  const live=await call('student','read',{id:note.id});assert.equal(live.body,'Original body');assert.equal(live.version,1);
  await call('owner','status',{ids:[note.id],state:'published'});assert.equal((await call('student','read',{id:note.id})).body,'Private draft');
  await call('owner','status',{ids:[note.id],state:'draft'});assert(!(await call('student','init')).items.some(item=>item.id===note.id));await call('student','read',{id:note.id},403);
});

test('Scheduled publication pins the selected snapshot, not a later private draft',async()=>{
  const {call,db}=await begin();const doc=await call('owner','cms-save',{kind:'page',data:page('Scheduled')});
  await call('owner','cms-schedule',{id:doc.id,revision:1,due:Date.now()+60000});
  await call('owner','cms-save',{kind:'page',id:doc.id,revision:1,data:page('Later private draft')});
  db.prepare('UPDATE cms_documents SET due=? WHERE id=?').run(Date.now()-100,doc.id);
  assert.equal((await call('guest','cms-page',{path:'/test-page'})).document.value.blocks[0].text,'Scheduled');
  const value={...base('note'),title:'Note',body:'Live'},note=await call('owner','store',{value,publish:true});
  await call('owner','store',{id:note.id,version:1,value:{...value,body:'Scheduled'}});
  await call('owner','status',{ids:[note.id],state:'scheduled',due:Date.now()+60000});
  assert.equal((await call('student','read',{id:note.id})).body,'Live');
  await call('owner','store',{id:note.id,version:2,value:{...value,body:'Private later'}});
  db.prepare('UPDATE resource_schedules SET due=? WHERE resource=?').run(Date.now()-100,note.id);await call('guest','init');
  assert.equal((await call('student','read',{id:note.id})).body,'Scheduled');
});

test('Manual access grants and revocations are enforced on the backend',async()=>{
  const {call}=await begin();const note=await call('owner','store',{value:{...base('note'),title:'Paid note',body:'Private',access:'Paid',price:500},publish:true});
  await call('student','read',{id:note.id},403);const grant={uid:'u:student',product:note.id,expires:Date.now()+86400000};
  await call('student','cms-enrol',grant,403);await call('owner','cms-enrol',grant);assert.equal((await call('student','read',{id:note.id})).body,'Private');
  await call('owner','cms-enrol',{...grant,revoked:true});await call('student','read',{id:note.id},403);
});

test('Media references protect files in both live content and recoverable versions',async()=>{
  const {call}=await begin();const png=Uint8Array.from([137,80,78,71,13,10,26,10,...Array(20).fill(0)]);
  const file=await call('owner','upload&purpose=material&name=sample.png',png,200,'image/png');
  const data=page();data.value.blocks=[{id:'image1',type:'image',file:file.id,alt:'Example',style:{}}];const doc=await call('owner','cms-save',{kind:'page',data});
  await call('guest','cms-file',{id:file.id,document:doc.id},403);await call('owner','cms-publish',{id:doc.id,revision:1});
  assert((await call('guest','cms-file',{id:file.id,document:doc.id})).url.startsWith('/api?ticket='));
  await call('owner','cms-media-edit',{id:file.id,filename:'renamed.png',folder:'Diagrams',archived:true},409);
  await call('owner','cms-media-edit',{id:file.id,filename:'renamed.png',folder:'Diagrams',archived:false});
  const row=(await call('owner','cms-media')).files[0];assert.equal(row.bytes,png.length);assert.equal(row.folder,'Diagrams');
  await call('owner','cms-unpublish',{id:doc.id,revision:1});await call('guest','cms-file',{id:file.id,document:doc.id},403);
  await call('owner','cms-media-edit',{id:file.id,filename:'renamed.png',folder:'Diagrams',archived:true},409);
});

test('Unsafe links, arbitrary styles, reserved routes and CSV formulas are handled safely',async()=>{
  const {call}=await begin();
  for(const url of ['javascript:alert(1)','//evil.test','/\\evil.test','data:text/html,a','https://a.test\n'])assert.equal(safeUrl(url),false);
  assert(safeUrl('/notes'));assert(safeUrl('https://example.test/x'));assert(videoUrl('https://www.youtube-nocookie.com/embed/abcdefg'));assert(!videoUrl('https://evil.test/embed/abcdefg'));
  const data=page();data.value.blocks=[{id:'button',type:'button',url:'javascript:alert(1)',label:'Unsafe'}];await call('owner','cms-save',{kind:'page',data},400);
  const styled=page();styled.value.blocks[0].style={position:'fixed'};await call('owner','cms-save',{kind:'page',data:styled},400);
  await call('owner','cms-save',{kind:'page',data:page('x','/admin/hijack')},400);await call('owner','cms-save',{kind:'invalid',data:page()},400);
  assert.equal(csvCell('=1+1'),'"\'=1+1"');assert.equal(csvCell('a"b'),'"a""b"');
});

test('Unpublished appearance and private permissions are not exposed to students',async()=>{
  const {call}=await begin();const doc=await call('owner','cms-save',{kind:'theme',data:{title:'Appearance',slug:'site',value:{brand:'Unreleased brand',primary:'#123456'}}});
  assert.notEqual((await call('guest','init')).settings.brand,'Unreleased brand');await call('guest','init',{preview:true},403);
  assert.equal((await call('owner','init',{preview:true})).settings.brand,'Unreleased brand');await call('owner','cms-publish',{id:doc.id,revision:1});
  const init=await call('guest','init');assert.equal(init.settings.brand,'Unreleased brand');assert.deepEqual(init.cms.permissions,[]);
  const manifest=await call('owner','backup');assert.equal(manifest.version,2);assert(manifest.tables.includes('cms_revisions'));assert(manifest.tables.includes('resource_publications'));
});

test('Offline backup restoration preserves CMS history and publication pointers',async()=>{
  const {tmpdir}=await import('node:os'),{join}=await import('node:path'),{execFileSync}=await import('node:child_process');
  const {call}=await begin(),doc=await call('owner','cms-save',{kind:'page',data:page('Recover me')});await call('owner','cms-publish',{id:doc.id,revision:1});
  const manifest=await call('owner','backup'),data={};
  for(const table of manifest.tables){data[table]=[];let cursor=0;for(;;){const {rows}=await call('owner','backup',{table,cursor});if(!rows.length)break;cursor=rows.at(-1).backup_id;data[table].push(...rows.map(({backup_id,...row})=>row));}}
  const dir=fs.mkdtempSync(join(tmpdir(),'academy-restore-'));
  try{
    fs.writeFileSync(join(dir,'database.json'),JSON.stringify({version:2,data}));
    execFileSync('python3',['-c','import zipfile,sys; z=zipfile.ZipFile(sys.argv[2],"w"); z.write(sys.argv[1],"database.json"); z.close()',join(dir,'database.json'),join(dir,'backup.zip')]);
    execFileSync('python3',['scripts/restore.py',join(dir,'backup.zip'),join(dir,'restored')]);
    const output=execFileSync('python3',['-c','import sqlite3,sys; d=sqlite3.connect(sys.argv[1]); print(d.execute("PRAGMA integrity_check").fetchone()[0]); print(d.execute("SELECT count(*) FROM cms_documents WHERE published IS NOT NULL").fetchone()[0]); print(d.execute("SELECT count(*) FROM resource_publications").fetchone()[0])',join(dir,'restored','academy.db')],{encoding:'utf8'}).trim().split('\n');
    assert.deepEqual(output,['ok','1','4']);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Course grants respect chapter locks, expiry and independent resource access',async()=>{
  const {call,db}=await begin();const note=await call('owner','store',{value:{...base('note'),title:'Course material',body:'Restricted lesson',access:'Paid',price:500},publish:true});
  const data={title:'Anthropology course',slug:'/courses/anthropology',value:{description:'A test course',access:'Paid',price:1000,units:[{title:'Unit 1',chapters:[{title:'Topic',locked:false,resources:[note.id]}]}]}};
  const course=await call('owner','cms-save',{kind:'course',data});await call('owner','cms-publish',{id:course.id,revision:1});
  assert.equal((await call('student','cms-page',{path:data.slug,kind:'course'})).enrolled,false);await call('student','read',{id:note.id},403);
  const grant={uid:'u:student',product:course.id,expires:Date.now()+86400000};await call('owner','cms-enrol',grant);
  assert.equal((await call('student','cms-page',{path:data.slug,kind:'course'})).enrolled,true);assert.equal((await call('student','read',{id:note.id})).body,'Restricted lesson');
  data.value.units[0].chapters[0].locked=true;await call('owner','cms-save',{id:course.id,revision:1,kind:'course',data});await call('owner','cms-publish',{id:course.id,revision:2});await call('student','read',{id:note.id},403);
  await call('owner','cms-enrol',{...grant,product:note.id});assert.equal((await call('student','read',{id:note.id})).body,'Restricted lesson');
  await call('owner','cms-enrol',{...grant,product:note.id,revoked:true});await call('student','read',{id:note.id},403);
  db.prepare('UPDATE cms_enrolments SET expires=? WHERE product=?').run(Date.now()-1,course.id);assert.equal((await call('student','cms-page',{path:data.slug,kind:'course'})).enrolled,false);
});

test('A course-only editor can select resource metadata without reading restricted lessons',async()=>{
  const {call}=await begin();const note=await call('owner','store',{value:{...base('note'),title:'Restricted',body:'Secret lesson',access:'Paid',price:500},publish:true});
  await call('owner','cms-invite',{email:'courseeditor@example.test',permissions:['courses'],approval:true});await call('courseeditor','init');
  const options=await call('courseeditor','cms-resource-options');assert(options.resources.some(item=>item.id===note.id));assert(options.resources.every(item=>!('body' in item)));
  await call('courseeditor','read',{id:note.id},403);await call('courseeditor','cms-media',{},403);
  await call('courseeditor','store',{value:{...base('note'),title:'Unauthorised',body:'Text'}},403);
  await call('owner','cms-permissions',{id:'u:courseeditor',permissions:['courses'],approval:true,disabled:true});await call('courseeditor','init',{},403);
});
