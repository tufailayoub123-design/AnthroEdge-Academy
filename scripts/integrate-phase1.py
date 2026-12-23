"""Connect only Phase 1. Fail closed when an existing source anchor differs."""
from pathlib import Path

changes = {}
def change(name, old, new, marker):
    s = changes.get(name, Path(name).read_text())
    if marker in s:
        return
    if s.count(old) != 1:
        raise RuntimeError('Unexpected source anchor in '+name+'; inspect before editing')
    changes[name] = s.replace(old, new, 1)

change('lib/server.mjs', 'import { daily }', 'import { ownerDashboard, FILTER_KEY, dashboardFilters } from "./owner-dashboard.mjs";\nimport { daily }', 'import { ownerDashboard,')
change('lib/server.mjs', '''    const b = await request.json(),
      id = String(b.id || "");''', '''    let b;
    try {
      const body = await request.text();
      need(new TextEncoder().encode(body).length <= 1600000,"Expected JSON up to 1.6 MB.",400);
      b = JSON.parse(body);
    } catch (error) { if (error.status) throw error; need(false,"Invalid JSON",400); }
    need(b && typeof b === "object" && !Array.isArray(b),"Expected a JSON object",400);
    const id = String(b.id || "");''', '"Expected a JSON object"')
change('lib/server.mjs', '    const resource = async (rid) => {', '    if (action === "owner-dashboard") return json(await ownerDashboard({me,all,get,now},b));\n    const resource = async (rid) => {', 'action === "owner-dashboard"')
change('lib/server.mjs', '    if (action === "remember") {', '''    if (action === "remember" && id.startsWith("owner-dashboard:")) {
      need(owner,"Owner access required");
      need(id === FILTER_KEY,"Unknown owner preference",400);
      dashboardFilters(b.value,now);
    }
    if (action === "remember") {''', 'id.startsWith("owner-dashboard:")')
change('app/academy.jsx', 'const Admin = lazy(() => import("./admin")),', 'const OwnerDashboard = lazy(() => import("./owner-dashboard")),\n  Admin = lazy(() => import("./admin")),', 'OwnerDashboard = lazy')
change('app/academy.jsx', '            ) : page === "admin" ? (', '            ) : page === "owner" ? (\n              <OwnerDashboard />\n            ) : page === "admin" ? (', '<OwnerDashboard />')
change('app/academy.jsx', '        <div className="row account">', '        <div className="row account">\n          {me?.role === "owner" && <Link className="btn" to="/owner">Owner Dashboard</Link>}', 'to="/owner">Owner Dashboard')
change('app/admin.jsx', '  const [tab, T] = useState("Materials"),', '  const {query} = useApp();\n  const [tab, T] = useState(query.get("tab") || "Materials"),', 'useState(query.get("tab")')
change('app/admin.jsx', '  const filter = resources.filter((x) =>', '  const filter = resources.filter(x => !query.get("filter") || (query.get("filter") === "pyq" ? !!x.data.year : x.kind === query.get("filter"))).filter((x) =>', 'resources.filter(x => !query.get("filter")')
change('app/admin.jsx', '        <h3>Academy desk</h3>', '        <h3>Academy desk</h3>\n        {owner && <Link className="btn" to="/owner">Owner Dashboard</Link>}', '{owner && <Link className="btn" to="/owner">')
readme = Path('README.md').read_text()
if '## Controlled Phase 1 owner dashboard' not in readme:
    changes['README.md'] = readme + '''

## Controlled Phase 1 owner dashboard

Work on `phase/1-owner-dashboard` is restricted to Phase 1. The existing site and `/admin` tools remain; `/owner` adds owner-only database reporting. Course locking is Phase 2 and has not been started. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md), [owner approval protocol](docs/development/OWNER_APPROVAL_PROTOCOL.md) and [Phase 1 owner guide](docs/development/PHASE_1_OWNER_GUIDE.md).

This phase adds no database migration, new payment integration or production deployment. Missing later-phase schema is displayed as unavailable, not invented data. Test/legacy payments are not certified live revenue.

Verify with `node --test tests/owner-dashboard.mjs tests/pyqs.mjs tests/pyq-worksheet.mjs`, `npm test`, `npm run build`, and the isolated browser checks in `.github/workflows/phase1.yml`. Never use the local-development identity mechanism on a public host. Keep the existing Site identity gateway and DB/BUCKET bindings.

Do not start another phase or publish to production without explicit owner approval.
'''
# Validate every anchor before writing any changed source.
for name, content in changes.items():
    Path(name).write_text(content)
print('Phase 1 connected. Existing routes, payment logic and database tables are preserved.')
