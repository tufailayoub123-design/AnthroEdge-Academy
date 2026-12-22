import { need } from './engine.mjs';
import { permissions, scopeFor, validateDocument, referencedFiles, validFile } from './cms-schema.mjs';
const J=JSON.stringify, P=JSON.parse;
export async function createCms(c) {
  const {get,all,run,stmt,batch,uid,now,log}=c;
  let me=c.me;
  if (me?.role === 'student') {
    const invite=await get('SELECT * FROM cms_invites WHERE email=? AND expires>?',me.email,now);
    if (invite) {
      await batch([
        stmt('INSERT OR REPLACE INTO cms_permissions SELECT ?,permissions,approval FROM cms_invites WHERE email=? AND expires>?',uid,me.email,now),
        stmt("UPDATE people SET role='editor' WHERE id=? AND role='student' AND EXISTS(SELECT 1 FROM cms_invites WHERE email=? AND expires>?)",uid,me.email,now),
        stmt('DELETE FROM cms_invites WHERE email=?',me.email)
      ]);
      me=await get('SELECT * FROM people WHERE id=?',uid);
      await log('editor invitation accepted',uid);
    }
  }
  const owner=me?.role === 'owner';
  const grant=me?.role === 'editor' ? await get('SELECT * FROM cms_permissions WHERE uid=?',uid) : null;
  const allowed=owner ? permissions : grant ? P(grant.permissions) : [];
  const has=p => owner || me?.role === 'editor' && allowed.includes(p);
  const publish=p => owner || has(p) && has('publish') && !grant?.approval;
  const requireScope=p => need(has(p));
  const pack=r => ({...r,draft:P(r.draft),published:r.published?P(r.published):null,scheduled:r.scheduled?P(r.scheduled):null});
  async function changed(sql,...args) {
    const r=await run(sql,...args);
    need(Number(r?.meta?.changes ?? r?.changes)>0,'Content changed during this operation. Reload and try again.',409);
  }
  async function due() {
    await batch([
      stmt('INSERT INTO resource_publications SELECT resource,version FROM resource_schedules WHERE due<=? ON CONFLICT(resource) DO UPDATE SET version=excluded.version',now),
      stmt("UPDATE resources SET state='published',due=0 WHERE id IN (SELECT resource FROM resource_schedules WHERE due<=?)",now),
      stmt('DELETE FROM resource_schedules WHERE due<=?',now),
      stmt("INSERT INTO events(uid,action,target,created) SELECT 'system','scheduled CMS publication',id,? FROM cms_documents WHERE due<=? AND archived=0",now,now),
      stmt("UPDATE cms_documents SET published=scheduled,published_revision=scheduled_revision,scheduled=NULL,scheduled_revision=NULL,due=NULL,review='published' WHERE due<=? AND archived=0",now)
    ]);
  }
  async function document(id) {
    const row=await get('SELECT * FROM cms_documents WHERE id=?',id);
    need(row,'Content not found',404); requireScope(scopeFor(row.kind)); return row;
  }
  async function attachments(data) {
    for (const file of referencedFiles(data)) {
      const f=await get("SELECT u.type,m.archived FROM uploads u LEFT JOIN cms_media m ON m.file=u.id WHERE u.id=? AND purpose='material'",file);
      need(f && !f.archived && f.type.startsWith('image/'),'Choose an available image from the library',400);
    }
  }
  async function save(kind,data,id,revision) {
    requireScope(scopeFor(kind)); validateDocument(kind,data); await attachments(data);
    if (kind === 'course') for (const u of data.value.units) for (const ch of u.chapters) for (const rid of ch.resources)
      need(await get("SELECT id FROM resources WHERE id=? AND state!='archived'",rid),'Course contains an unavailable resource',400);
    const old=id?await document(id):null;
    need(!old || old.kind===kind,'Content type cannot change',400);
    need(!old || !old.archived,'Restore this item first',409);
    need(!old || old.revision===revision,'A newer draft exists. Reload before saving.',409);
    need(!old?.published && !old?.scheduled || old.slug===data.slug,'Published or scheduled URLs cannot change; existing links are preserved.',400);
    const duplicate=await get('SELECT id FROM cms_documents WHERE kind=? AND slug=?',kind,data.slug);
    need(!duplicate || duplicate.id===id,'That URL already exists, including in the recycle bin.',409);
    const key=id || crypto.randomUUID(), next=(old?.revision || 0)+1, raw=J(data);
    const condition='id=? AND revision=? AND archived=0 AND ((published IS NULL AND scheduled IS NULL) OR slug=?)';
    const ops=old ? [
      stmt('INSERT INTO cms_revisions SELECT id,?,?,?,? FROM cms_documents WHERE '+condition,next,raw,now,uid,key,revision,data.slug),
      stmt("UPDATE cms_documents SET title=?,slug=?,draft=?,revision=?,review='draft',updated=?,updated_by=? WHERE "+condition,data.title,data.slug,raw,next,now,uid,key,revision,data.slug)
    ] : [
      stmt('INSERT INTO cms_documents(id,kind,slug,title,draft,revision,updated,updated_by) VALUES(?,?,?,?,?,?,?,?)',key,kind,data.slug,data.title,raw,next,now,uid),
      stmt('INSERT INTO cms_revisions VALUES(?,?,?,?,?)',key,next,raw,now,uid)
    ];
    try { await batch(ops); } catch(e) { if(/unique|constraint/i.test(e.message)) need(false,'A concurrent save changed this content. Reload before saving.',409); throw e; }
    const row=await get('SELECT * FROM cms_documents WHERE id=?',key);
    need(row && row.revision===next && row.draft===raw && !row.archived,'Content changed during this operation. Reload before saving.',409);
    await log('CMS draft v'+next,key); return pack(row);
  }
  async function init(preview=false) {
    if(preview)requireScope('design'); await due();
    const row=await get("SELECT * FROM cms_documents WHERE kind='theme' AND slug='site' AND archived=0");
    const raw=row && (preview?row.draft:row.published);
    return {permissions:allowed,approval:!owner && !!grant?.approval,preview,theme:raw?P(raw).value:null,themeId:raw?row.id:null};
  }
  async function access(resource) {
    if(!me)return false;
    if(await get('SELECT uid FROM cms_enrolments WHERE uid=? AND product=? AND revoked=0 AND expires>?',uid,resource,now))return true;
    const rows=await all("SELECT d.published FROM cms_documents d JOIN cms_enrolments e ON e.product=d.id WHERE e.uid=? AND e.revoked=0 AND e.expires>? AND d.kind='course' AND d.archived=0 AND d.published IS NOT NULL",uid,now);
    return rows.some(r=>{const v=P(r.published).value;return (!v.expires || now<v.expires) && v.units.some(u=>u.chapters.some(ch=>!ch.locked && ch.resources.includes(resource)));});
  }
  async function handle(action,b) {
    if(!action?.startsWith('cms-'))return undefined;
    const id=String(b.id || '');
    if(action==='cms-page') {
      const kind=b.kind==='course'?'course':'page'; if(b.preview)requireScope(scopeFor(kind)); await due();
      const row=b.preview && b.id?await get('SELECT * FROM cms_documents WHERE id=? AND kind=? AND archived=0',id,kind):await get('SELECT * FROM cms_documents WHERE slug=? AND kind=? AND archived=0',String(b.path || '/'),kind);
      const raw=row && (b.preview?row.draft:row.published); if(!raw)return {document:null}; const d=P(raw);
      if(kind==='course') {
        const v=d.value;
        const enrolled=owner || has('courses') || v.access==='Free' || v.access==='Members' && !!me || !!(await get('SELECT uid FROM cms_enrolments WHERE uid=? AND product=? AND revoked=0 AND expires>?',uid,row.id,now));
        const open=enrolled && (!v.expires || v.expires>now);
        return {document:{id:row.id,kind,...d,value:{...v,units:v.units.map(u=>({...u,chapters:u.chapters.map(ch=>({...ch,resources:open && !ch.locked?ch.resources:[],locked:ch.locked || !open}))}))}},enrolled:open};
      }
      return {document:{id:row.id,kind,...d}};
    }
    if(action==='cms-courses') {
      await due(); return {courses:(await all("SELECT id,published FROM cms_documents WHERE kind='course' AND published IS NOT NULL AND archived=0")).map(r=>{const d=P(r.published),{units,...v}=d.value;return {id:r.id,title:d.title,slug:d.slug,...v};})};
    }
    if(action==='cms-file') {
      need(validFile(id)); const f=await get("SELECT u.*,m.archived FROM uploads u LEFT JOIN cms_media m ON m.file=u.id WHERE u.id=? AND u.purpose='material'",id); need(f && !f.archived);
      let ok=has('media');
      if(b.document) { const d=await get('SELECT * FROM cms_documents WHERE id=? AND archived=0',String(b.document)); ok=ok || !!(d && (d.published && referencedFiles(P(d.published)).includes(id) || has(scopeFor(d.kind)) && referencedFiles(P(d.draft)).includes(id))); }
      need(ok); const token=crypto.randomUUID(); await run('INSERT INTO tickets VALUES(?,?,?,?,0)',token,uid,id,now+300000); return {url:'/api?ticket='+token,type:f.type};
    }
    need(owner || me?.role==='editor');
    if(action==='cms-list')return {documents:(await all('SELECT * FROM cms_documents ORDER BY updated DESC')).filter(r=>has(scopeFor(r.kind))).map(pack),permissions:allowed,approval:!owner && !!grant?.approval};
    if(action==='cms-save')return save(b.kind,b.data,id,b.revision);
    if(action==='cms-history') { await document(id); return {versions:await all('SELECT * FROM cms_revisions WHERE document=? ORDER BY revision DESC LIMIT 100',id)}; }
    if(action==='cms-restore-version') { const d=await document(id),v=await get('SELECT data FROM cms_revisions WHERE document=? AND revision=?',id,Number(b.version)); need(v,'Version not found',404); return save(d.kind,P(v.data),id,b.revision); }
    if(['cms-publish','cms-schedule','cms-unpublish','cms-submit','cms-trash','cms-recover'].includes(action)) {
      const d=await document(id),canPublish=publish(scopeFor(d.kind)); need(d.revision===b.revision,'A newer revision exists. Reload first.',409);
      if(action==='cms-submit') { need(!d.archived); await changed("UPDATE cms_documents SET review='pending' WHERE id=? AND revision=? AND archived=0",id,b.revision); }
      else {
        need(canPublish || ['cms-trash','cms-recover'].includes(action) && !d.published && !d.scheduled,'Owner approval or publishing permission is required');
        if(action==='cms-publish') { need(!d.archived); await attachments(P(d.draft)); await changed("UPDATE cms_documents SET published=draft,published_revision=revision,scheduled=NULL,scheduled_revision=NULL,due=NULL,review='published' WHERE id=? AND revision=? AND archived=0",id,b.revision); }
        if(action==='cms-schedule') { need(!d.archived && Number.isSafeInteger(b.due) && b.due>now,'Choose a future publication time',400); await attachments(P(d.draft)); await changed("UPDATE cms_documents SET scheduled=draft,scheduled_revision=revision,due=?,review='scheduled' WHERE id=? AND revision=? AND archived=0",b.due,id,b.revision); }
        const restriction=canPublish?'':' AND published IS NULL AND scheduled IS NULL';
        if(action==='cms-unpublish' || action==='cms-trash')await changed("UPDATE cms_documents SET published=NULL,published_revision=NULL,scheduled=NULL,scheduled_revision=NULL,due=NULL,archived=?,review='draft' WHERE id=? AND revision=?"+restriction,action==='cms-trash'?1:0,id,b.revision);
        if(action==='cms-recover')await changed('UPDATE cms_documents SET archived=0 WHERE id=? AND revision=?'+restriction,id,b.revision);
      }
      await log(action,id); return {ok:true};
    }
    if(action==='cms-media') { requireScope('media'); return {files:await all("SELECT u.*,m.folder,m.bytes,m.archived FROM uploads u LEFT JOIN cms_media m ON m.file=u.id WHERE u.purpose='material' ORDER BY u.created DESC")}; }
    if(action==='cms-media-edit') {
      requireScope('media'); need(await get("SELECT id FROM uploads WHERE id=? AND purpose='material'",id),'File not found',404);
      need(typeof b.filename==='string' && b.filename.trim().length>0 && b.filename.length<=150 && !/[\r\n\u0000]/.test(b.filename) && typeof b.folder==='string' && b.folder.length<=120,'Invalid filename or folder',400);
      if(b.archived) { const used=await get('SELECT resource FROM versions WHERE instr(data,?)>0 LIMIT 1',id) || await get('SELECT document FROM cms_revisions WHERE instr(data,?)>0 LIMIT 1',id); need(!used,'This file is used by content or a recoverable version. It cannot be deleted.',409); }
      await batch([stmt('UPDATE uploads SET filename=? WHERE id=?',b.filename.trim(),id),stmt('INSERT INTO cms_media(file,folder,archived) VALUES(?,?,?) ON CONFLICT(file) DO UPDATE SET folder=excluded.folder,archived=excluded.archived',id,b.folder.trim(),+!!b.archived)]);
      await log('media metadata updated',id); return {ok:true};
    }
    if(action==='cms-resource-options') {
      requireScope('courses');
      return {resources:(await all("SELECT r.id,r.kind,r.state,v.data FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current WHERE r.state!='archived' ORDER BY r.changed DESC")).map(r=>{const v=P(r.data);return {id:r.id,kind:r.kind,state:r.state,title:v.title,access:v.access};})};
    }
    need(owner);
    if(action==='cms-editors')return {people:await all("SELECT p.id,p.email,p.name,p.role,p.active,c.permissions,c.approval FROM people p LEFT JOIN cms_permissions c ON c.uid=p.id WHERE p.role IN ('editor','student') ORDER BY p.email"),invitations:await all('SELECT * FROM cms_invites ORDER BY expires DESC')};
    if(action==='cms-permissions' || action==='cms-invite') {
      need(Array.isArray(b.permissions) && b.permissions.every(p=>permissions.includes(p)) && typeof b.approval==='boolean','Invalid permissions',400); const grants=J([...new Set(b.permissions)]);
      if(action==='cms-permissions') {
        const person=await get('SELECT * FROM people WHERE id=?',id); need(person && person.role!=='owner');
        await batch([stmt('INSERT INTO cms_permissions VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET permissions=excluded.permissions,approval=excluded.approval',id,grants,+b.approval),stmt("UPDATE people SET role=?,active=? WHERE id=? AND role!='owner'",b.revoke?'student':'editor',b.disabled?0:1,id),...(b.revoke?[stmt('DELETE FROM cms_invites WHERE email=?',person.email)]:[])]);
      } else {
        const email=String(b.email || '').trim().toLowerCase(); need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length<=254,'Enter a valid email',400);
        need(!(await get("SELECT id FROM people WHERE email=? AND role='owner'",email)));
        await run('INSERT INTO cms_invites VALUES(?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET permissions=excluded.permissions,approval=excluded.approval,expires=excluded.expires,created_by=excluded.created_by',email,grants,+b.approval,now+7*86400000,uid);
      }
      await log(action,id || b.email); return {ok:true,emailSent:false};
    }
    if(action==='cms-cancel-invite') { await run('DELETE FROM cms_invites WHERE email=?',String(b.email)); await log(action,b.email); return {ok:true}; }
    if(action==='cms-students')return {people:await all('SELECT id,email,name,role,joined,active FROM people ORDER BY joined DESC'),attempts:await all('SELECT id,uid,resource,started,finished,score FROM attempts ORDER BY started DESC LIMIT 5000'),enrolments:await all('SELECT * FROM cms_enrolments'),orders:await all('SELECT * FROM orders ORDER BY created DESC LIMIT 5000'),progress:await all('SELECT uid,k,changed FROM private_state ORDER BY changed DESC LIMIT 5000')};
    if(action==='cms-enrol') {
      need(await get("SELECT id FROM people WHERE id=? AND role!='owner'",String(b.uid)),'Choose a registered student',400);
      need(await get("SELECT id FROM cms_documents WHERE id=? AND kind='course'",String(b.product)) || await get('SELECT id FROM resources WHERE id=?',String(b.product)),'Choose a course or resource',400);
      need(Number.isSafeInteger(b.expires) && (b.revoked || b.expires>now),'Choose a future access expiry',400);
      await run('INSERT INTO cms_enrolments VALUES(?,?,?,?,?,?) ON CONFLICT(uid,product) DO UPDATE SET expires=excluded.expires,revoked=excluded.revoked,created_by=excluded.created_by',b.uid,b.product,b.expires,+!!b.revoked,uid,now);
      await log('access '+(b.revoked?'revoked':'granted'),b.uid+':'+b.product); return {ok:true};
    }
    need(false,'Unknown CMS action',404);
  }
  return {me,has,publish,allowed,init,handle,access};
}
