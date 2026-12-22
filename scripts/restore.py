"""Reconstruct a fresh SQLite database, import SQL and a private object directory. No live writes."""
from pathlib import Path
import sqlite3, zipfile, json, sys, uuid
archive, destination=sys.argv[1:]
out=Path(destination)
out.mkdir(mode=0o700,exist_ok=False)
(out/'objects').mkdir(mode=0o700)
db=sqlite3.connect(out/'academy.db')
db.executescript((Path(__file__).resolve().parents[1]/'drizzle/0000_academy.sql').read_text())
expected={'people','resources','versions','attempts','private_state','submissions','settings','uploads','events','orders','inbox'}
with zipfile.ZipFile(archive) as z, db:
    dataset=json.loads(z.read('database.json'))
    if dataset['version']!=1 or set(dataset['data'])!=expected: raise ValueError('Check backup schema version')
    for table,rows in dataset['data'].items():
        columns=[r[1] for r in db.execute('PRAGMA table_info('+table+')')]
        db.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for c in columns)+')',[[r[c] for c in columns] for r in rows])
        print(table,len(rows))
    for f in dataset['data']['uploads']:
        name=str(uuid.UUID(f['id']))
        (out/'objects'/name).write_bytes(z.read('objects/'+name))
if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok': raise ValueError('Integrity check failed')
with (out/'rows.sql').open('w',encoding='utf8') as f:
    for line in db.iterdump():
        if line.startswith('INSERT INTO "') and line.split('"')[1] in expected: f.write(line+'\n')
print('Offline restore complete. Check the rows and object counts before migration.')
