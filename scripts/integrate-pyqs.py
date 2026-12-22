"""Connect the PYQ hub without replacing the existing academy or touching its data."""
from pathlib import Path

path = Path('app/academy.jsx')
source = path.read_text()
original = source
if 'Pyqs = lazy(() => import("./pyqs"))' not in source:
    anchor = '  Study = lazy(() => import("./study"));'
    if source.count(anchor) != 1:
        raise RuntimeError('Academy import changed; review the integration manually.')
    source = source.replace(anchor, '  Study = lazy(() => import("./study")),\n  Pyqs = lazy(() => import("./pyqs"));', 1)
if 'page === "pyqs" ? (\n              <Pyqs />' not in source:
    anchor = '            ) : [\n                "net",'
    if source.count(anchor) != 1:
        raise RuntimeError('Academy route changed; review the integration manually.')
    source = source.replace(anchor, '            ) : page === "pyqs" ? (\n              <Pyqs />\n            ) : [\n                "net",', 1)
if source != original:
    path.write_text(source)
    print('Connected PYQ hub; all existing routes and database records retained.')
else:
    print('PYQ integration already present; no changes needed.')
