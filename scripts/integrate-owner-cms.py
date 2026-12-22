"""One-time source integration for the existing academy. Never connects to production.

Each edit checks its original anchor before writing. Run in an isolated checkout,
review the diff, run tests/build, then commit the generated source changes.
"""
from pathlib import Path

changes = {}
def read(name):
    return changes.get(name, Path(name).read_text())
def edit(name, old, new):
    source = read(name)
    if old not in source:
        raise RuntimeError('Integration anchor missing in ' + name + ': ' + old[:100])
    changes[name] = source.replace(old, new, 1)
def write(name, content):
    changes[name] = content

server = 'lib/server.mjs'
if 'createCms' not in read(server):
    edit(server, 'import { daily }', 'import { createCms } from "./cms.mjs";\nimport { cmsTables, scopeFor } from "./cms-schema.mjs";\nimport { daily }')
    edit(server, '    const owner = me?.role === "owner",\n      editor = owner || me?.role === "editor",\n      evaluator = owner || me?.role === "evaluator";\n', '')
    edit(server, '    if (action === "upload") {', '    const cms = await createCms({get,all,run,stmt,batch,uid,now,log,env,me});\n    me = cms.me;\n    const owner = me?.role === "owner", editor = owner || me?.role === "editor", evaluator = owner || me?.role === "evaluator";\n    if (action === "upload") {')
    edit(server, '((editor && purpose === "material") ||', '((cms.has("media") && purpose === "material") ||')
    edit(server, '''      await run(
        "INSERT INTO uploads VALUES(?,?,?,?,?,?)",
        id,
        uid,
        type,
        (url.searchParams.get("name") || "upload").slice(0, 150),
        purpose,
        now,
      );''', '''      try {
        await batch([
          stmt("INSERT INTO uploads VALUES(?,?,?,?,?,?)",id,uid,type,(url.searchParams.get("name") || "upload").slice(0,150),purpose,now),
          ...(purpose === "material" ? [stmt("INSERT INTO cms_media(file,bytes) VALUES(?,?)",id,bytes.length)] : [])
        ]);
      } catch(error) { await env.BUCKET.delete?.(id); throw error; }''')
    edit(server, '    const b = await request.json(),\n      id = String(b.id || "");', '''    const body = await request.text();
    need(new TextEncoder().encode(body).length <= 1600000,"Expected JSON up to 1.6 MB.",400);
    let b; try { b = P(body); } catch { need(false,"Invalid JSON",400); }
    need(b && typeof b === "object" && !Array.isArray(b),"Expected an object",400);
    const id = String(b.id || "");
    const cmsResult = await cms.handle(action,b);
    if (cmsResult !== undefined) return json(cmsResult);''')
    edit(server, '      return { ...r, data: P(r.data) };', '''      if (!cms.has(scopeFor(r.kind)) && r.state === "published") {
        const live = await get("SELECT p.version,v.data FROM resource_publications p JOIN versions v ON v.resource=p.resource AND v.version=p.version WHERE p.resource=?",rid);
        if (live) return {...r,current:live.version,data:P(live.data)};
        return {...r,state:"draft",data:P(r.data)};
      }
      return { ...r, data: P(r.data) };''')
    edit(server, '      editor ||\n      (r.state === "published" &&', '      cms.has(scopeFor(r.kind)) ||\n      (r.state === "published" &&')
    edit(server, '(r.data.access === "Free" ||', '(r.data.access === "Free" ||\n          await cms.access(r.id) ||')
    edit(server, '    if (action === "init") {', '    if (action === "init") {\n      const cmsState = await cms.init(b.preview === true);')
    edit(server, '            stmt(\n              "INSERT OR IGNORE INTO versions VALUES(?,1,?,?)",', '            stmt("INSERT OR IGNORE INTO resource_publications VALUES(?,1)",key),\n            stmt(\n              "INSERT OR IGNORE INTO versions VALUES(?,1,?,?)",')
    edit(server, '''      await run(
        "UPDATE resources SET state='published' WHERE state='scheduled' AND due<=?",
        now,
      );''', '')
    edit(server, '        await all(listSQL + "WHERE state=\'published\' ORDER BY changed DESC")', '        await all("SELECT r.id,v.data FROM resources r JOIN resource_publications p ON p.resource=r.id JOIN versions v ON v.resource=p.resource AND v.version=p.version WHERE r.state=\'published\' ORDER BY r.changed DESC")')
    edit(server, '        settings: { ...defaults, ...(custom ? P(custom.data) : {}) },', '        settings: { ...defaults, ...(custom ? P(custom.data) : {}), ...(cmsState.theme || {}) },\n        cms: cmsState,')
    edit(server, '(editor && f.purpose === "material") || (logged && f.uid === uid);', 'cms.has("media") || (logged && f.uid === uid && f.purpose !== "material");')
    edit(server, '        resources,\n        inbox:', '        resources: resources.filter(r => cms.has(scopeFor(r.kind)) || r.kind === "mock" && cms.has("questions")),\n        inbox:')
    edit(server, 'inbox: await all("SELECT * FROM inbox ORDER BY created DESC LIMIT 250"),', 'inbox: owner ? await all("SELECT * FROM inbox ORDER BY created DESC LIMIT 250") : [],')
    edit(server, '    if (action === "resolve") {', '    if (action === "resolve") {\n      need(owner);')
    edit(server, '    if (action === "history") {', '    if (action === "history") {\n      need(cms.has(scopeFor((await resource(id)).kind)));')
    edit(server, '        "inbox",\n      ];', '        "inbox",\n        ...cmsTables,\n      ];')
    edit(server, '        return json({ tables, now });', '        return json({ tables, now, version: 2 });')
    edit(server, '      const v = b.value;\n      validate(v);', '''      const v = b.value;
      need(v && cms.has(scopeFor(v.kind)));
      if (b.publish) need(cms.publish(scopeFor(v.kind)),"Owner approval or publishing permission is required");
      validate(v);''')
    edit(server, '      const state = b.publish ? "published" : "draft";', '      const state = b.publish || existing?.state === "published" ? "published" : "draft";')
    edit(server, '''          fp,
        ),
      ]);
      await log(state + " v" + ver, rid);''', '''          fp,
        ),
        ...(b.publish ? [stmt("INSERT INTO resource_publications VALUES(?,?) ON CONFLICT(resource) DO UPDATE SET version=excluded.version",rid,ver),stmt("DELETE FROM resource_schedules WHERE resource=?",rid)] : []),
      ]);
      await log((b.publish ? "published" : "draft") + " v" + ver, rid);''')
    source = read(server)
    start = source.index('      await batch(\n        b.ids.map', source.index('    if (action === "status")'))
    end = source.index('      await log(b.state', start)
    write(server, source[:start] + '''      const ops=[];
      for (const key of b.ids) {
        const r=await resource(key);
        need(cms.has(scopeFor(r.kind)));
        if (["published","scheduled"].includes(b.state) || r.state === "published")
          need(cms.publish(scopeFor(r.kind)),"Owner approval or publishing permission is required");
        const state=b.state === "scheduled" && r.state === "published" ? "published" : b.state;
        ops.push(stmt("UPDATE resources SET state=?,due=?,changed=? WHERE id=?",state,b.due || 0,now,key));
        if (b.state === "published") ops.push(stmt("INSERT INTO resource_publications VALUES(?,?) ON CONFLICT(resource) DO UPDATE SET version=excluded.version",key,r.current));
        if (b.state === "scheduled") ops.push(stmt("INSERT INTO resource_schedules VALUES(?,?,?) ON CONFLICT(resource) DO UPDATE SET version=excluded.version,due=excluded.due",key,r.current,b.due));
        else ops.push(stmt("DELETE FROM resource_schedules WHERE resource=?",key));
        if (["draft","archived"].includes(b.state)) ops.push(stmt("DELETE FROM resource_publications WHERE resource=?",key));
      }
      await batch(ops);
''' + source[end:])

app='app/academy.jsx'
if 'CmsAdmin' not in read(app):
    edit(app, 'import Exhibit from "./exhibit";', 'import Exhibit from "./exhibit";\nimport { CmsPage, CmsCourses, CmsImage, CmsFavicon } from "./cms-public";')
    edit(app, 'const Admin = lazy(() => import("./admin")),', 'const CmsAdmin = lazy(() => import("./cms")),\n  Admin = lazy(() => import("./admin")),')
    edit(app, '  const { settings: s } = useApp();\n  return (\n    <Link to="/" className="brand">\n      <img alt="" src="/favicon.svg" />', '  const { settings: s, cms } = useApp();\n  return (\n    <Link to="/" className="brand">\n      {cms?.theme?.logo ? <CmsImage file={cms.theme.logo} document={cms.themeId} alt="" /> : <img alt="" src="/favicon.svg" />}')
    edit(app, 'const { settings: s, me, go } = useApp(),', 'const { settings: s, me, go, cms } = useApp(),')
    edit(app, '        <div className="row account">', '        <div className="row account">\n          {cms?.permissions?.includes("design") && <Link className="btn" to="/admin">Edit Website</Link>}')
    edit(app, '  function go(to) {\n    history.pushState', '''  function go(to) {
    if (query.get("sitePreview") === "1" && !to.startsWith("/admin")) {
      const target=new URL(to,location.origin); target.searchParams.set("sitePreview","1"); to=target.pathname+target.search;
    }
    history.pushState''')
    edit(app, '      put(await api("init"));', '      put(await api("init",{preview:new URLSearchParams(location.search).get("sitePreview") === "1"}));')
    edit(app, '      <div className={dark ? "app dark" : "app"}>', '''      <div className={(dark ? "app dark" : "app")+(data?.cms?.theme ? " cms-themed" : "")} style={data?.cms?.theme ? {fontFamily:settings.font,"--serif":settings.font,"--cms-radius":settings.radius === undefined ? undefined : settings.radius+"px",...(!dark ? {"--teal":settings.primary,"--paper":settings.background,"--ink":settings.foreground,"--card":settings.card} : {})} : undefined}>
        <CmsFavicon/>
        {data?.cms?.preview && <div className="banner" role="status">Private website preview. <a href="/">Exit preview</a></div>}''')
    edit(app, '              <Home />', '              <CmsPage path="/" fallback={<Home/>} legacy={<Home/>}/>')
    edit(app, '            ) : page === "admin" ? (\n              <Admin />', '''            ) : page === "admin" ? (
              id === "academy" || data?.me?.role === "evaluator" ? <Admin/> : <CmsAdmin legacy={<Home/>}/>
            ) : page === "courses" ? (
              id ? <CmsPage path={"/courses/"+id} fallback={<Other page="missing"/>}/> : <CmsCourses/>''')
    edit(app, '              <Other page={page} />', '              <CmsPage path={url.split("?")[0]} fallback={<Other page={page}/>}/>')
    edit(app, '{[...Object.keys(info), "contact", "admin"].map((p) => (', '{[...Object.keys(info), "contact", ...(["owner","editor","evaluator"].includes(data?.me?.role) ? ["admin"] : [])].map((p) => (')
    edit(app, '              <div className="meta">{settings.footer}</div>', '''              <div className="meta">{settings.footer}</div>
              {settings.contact && <p>{settings.contact}</p>}
              {settings.social?.length > 0 && <div className="row">{settings.social.map(link=><a key={link.url} href={link.url} rel="noreferrer" target="_blank">{link.label}</a>)}</div>}''')

admin='app/admin.jsx'
if 'Owner dashboard' not in read(admin):
    edit(admin, 'const [tab, T] = useState("Materials"),', 'const { query } = useApp();\n  const [tab, T] = useState(query.get("tab") || "Materials"),')
    edit(admin, '<h3>Academy desk</h3>', '<h3>Academy desk</h3>\n        <Link to="/admin">Owner dashboard</Link>')
    edit(admin, '  const filter = resources.filter((x) =>', '  const filter = resources.filter(x => !query.get("filter") || (query.get("filter") === "pyq" ? x.data.year : x.kind === query.get("filter"))).filter((x) =>')
    edit(admin, 'const { tables, now } = await api("backup"),', 'const { tables, now, version } = await api("backup"),')
    edit(admin, 'JSON.stringify({ version: 1, now, data })', 'JSON.stringify({ version, now, data })')

layout='app/layout.tsx'
if '"./cms.css"' not in read(layout):
    edit(layout, 'import "./globals.css";', 'import "./globals.css";\nimport "./cms.css";')
tests='tests/acceptance.mjs'
if 'readdirSync("drizzle")' not in read(tests):
    edit(tests, 'sql.exec(fs.readFileSync("drizzle/0000_academy.sql", "utf8"));', 'for (const file of fs.readdirSync("drizzle").filter(name=>name.endsWith(".sql")).sort()) sql.exec(fs.readFileSync("drizzle/"+file,"utf8"));')
    edit(tests, 'version: 1, now: backup.now', 'version: backup.version, now: backup.now')

metadata='lib/cms-metadata.ts'
if not Path(metadata).exists():
    write(metadata, '''import { env } from 'cloudflare:workers';
export async function publishedMetadata(path: string) {
  try {
    const row = await env.DB.prepare("SELECT published FROM cms_documents WHERE slug=? AND kind IN ('page','course') AND archived=0 AND published IS NOT NULL").bind(path).first<{published:string}>();
    if (!row) return null;
    const doc = JSON.parse(row.published);
    return {title:doc.title,description:doc.value.description || '',openGraph:{title:doc.title,description:doc.value.description || ''},robots:{index:true,follow:true}};
  } catch { return null; }
}
''')
page='app/[...slug]/page.tsx'
if 'publishedMetadata' not in read(page):
    edit(page, 'import Academy from "../academy";', 'import Academy from "../academy";\nimport { publishedMetadata } from "../../lib/cms-metadata";')
    edit(page, '  const [p] = (await params).slug;', '  const slug = (await params).slug;\n  const [p] = slug;\n  const custom=await publishedMetadata("/"+slug.join("/"));\n  if(custom)return custom;')
page='app/page.tsx'
if 'publishedMetadata' not in read(page):
    write(page, 'import { publishedMetadata } from "../lib/cms-metadata";\nexport const dynamic = "force-dynamic";\nexport async function generateMetadata() { return await publishedMetadata("/") || {}; }\n'+read(page))
if 'cms_documents' not in read('app/sitemap.ts'):
    write('app/sitemap.ts', '''import { env } from 'cloudflare:workers';
export const dynamic = 'force-dynamic';
export default async function sitemap() {
  const paths=new Set(['/', '/net', '/upsc', '/mocks', '/notes', '/pyqs', '/about', '/help', '/contact', '/courses']);
  try {
    const rows=await env.DB.prepare("SELECT slug FROM cms_documents WHERE kind IN ('page','course') AND published IS NOT NULL AND archived=0").all<{slug:string}>();
    for(const row of rows.results)paths.add(row.slug);
  } catch { /* Keep original public routes during an additive migration. */ }
  return [...paths].map(path=>({url:'https://anthroedge-academy.broadriver16.chatgpt.site'+path}));
}
''')

for name, content in changes.items():
    path=Path(name); path.parent.mkdir(parents=True,exist_ok=True); path.write_text(content)
print('Integrated existing source files:', ', '.join(changes) or 'already integrated')
