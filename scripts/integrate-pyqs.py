"""Idempotent source integration; no database changes or production deployment."""
from pathlib import Path

changes = {}
def read(name):
    return changes.get(name, Path(name).read_text())
def replace(name, old, new):
    source = read(name)
    if new in source:
        return
    if source.count(old) != 1:
        raise RuntimeError('Expected one integration anchor in ' + name + ': ' + old[:80])
    changes[name] = source.replace(old, new, 1)

app = 'app/academy.jsx'
if 'Pyqs = lazy(() => import("./pyqs"))' not in read(app):
    replace(app, '  Study = lazy(() => import("./study"));', '  Study = lazy(() => import("./study")),\n  Pyqs = lazy(() => import("./pyqs"));')
if 'page === "pyqs" ? (\n              <Pyqs />' not in read(app):
    replace(app, '            ) : [\n                "net",', '            ) : page === "pyqs" ? (\n              <Pyqs />\n            ) : [\n                "net",')

hub = 'app/pyqs.jsx'
if "import PyqWorksheet" not in read(hub):
    replace(hub, "import './pyqs.css';", "import './pyqs.css';\nimport PyqWorksheet from './pyq-worksheet';")
if "query.get('mode') === 'worksheet'" not in read(hub):
    replace(hub, '  return <section className="stack pyq-hub"', "  if (category.id === 'ugc-net' && session?.id === 'june-2026' && query.get('mode') === 'worksheet') return <PyqWorksheet/>;\n  return <section className=\"stack pyq-hub\"")
if 'Start June practice sheet' not in read(hub):
    replace(hub, '{s.source && <a className="pyq-source"', '{s.id === \'june-2026\' && <Link className="btn" to="/pyqs?exam=ugc-net&session=june-2026&mode=worksheet">Start June practice sheet</Link>}{s.source && <a className="pyq-source"')
replace(hub, ": 'Interactive paper awaiting upload'", ": s.id === 'june-2026' ? 'Official-paper worksheet available (ungraded)' : 'Verified paper and answer key pending'")
replace(hub, "'The interactive quiz will appear here after the verified question paper and answer key are added. Practice samples are not presented as previous-year questions.'", "session?.id === 'june-2026' ? 'Use Start June practice sheet above to read the official paper and save your answers. A separately scored quiz requires the verified answer key to be imported.' : 'A scored quiz will appear after the verified paper and answer key are published here. Practice samples are not presented as previous-year questions.'")

for name, source in changes.items():
    Path(name).write_text(source)
print('PYQ integration complete: ' + (', '.join(changes) if changes else 'already up to date'))
