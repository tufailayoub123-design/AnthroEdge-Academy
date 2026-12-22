"""Restore an export into a NEW private offline directory. Never writes to a live site."""
from pathlib import Path
import sqlite3
import zipfile
import json
import sys
import uuid

if len(sys.argv) != 3:
    raise SystemExit('Usage: python3 scripts/restore.py backup.zip NEW_DIRECTORY')
archive, destination = sys.argv[1:]
base = {'people', 'resources', 'versions', 'attempts', 'private_state', 'submissions', 'settings', 'uploads', 'events', 'orders', 'inbox'}
extra = {'cms_documents', 'cms_revisions', 'cms_permissions', 'cms_invites', 'cms_media', 'cms_enrolments', 'resource_publications', 'resource_schedules'}
migrations = sorted((Path(__file__).resolve().parents[1] / 'drizzle').glob('*.sql'))
with zipfile.ZipFile(archive) as source:
    if sum(item.file_size for item in source.infolist()) > 256 * 1024 * 1024:
        raise ValueError('Backup exceeds the offline restore size limit')
    dataset = json.loads(source.read('database.json'))
    version = dataset.get('version')
    expected = base if version == 1 else base | extra if version == 2 else set()
    if not expected or set(dataset.get('data', {})) != expected:
        raise ValueError('Unsupported backup schema or missing tables')
    # Fail before creating a recovery directory if objects or identifiers are invalid.
    objects = []
    for record in dataset['data']['uploads']:
        name = str(uuid.UUID(record['id']))
        source.getinfo('objects/' + name)
        objects.append(name)
    out = Path(destination)
    out.mkdir(mode=0o700, exist_ok=False)
    (out / 'objects').mkdir(mode=0o700)
    database = sqlite3.connect(out / 'academy.db')
    try:
        # Upgrade old archives only after importing their original rows.
        for path in migrations[:1] if version == 1 else migrations:
            database.executescript(path.read_text())
        with database:
            for table, rows in dataset['data'].items():
                columns = [row[1] for row in database.execute('PRAGMA table_info(' + table + ')')]
                database.executemany('INSERT INTO ' + table + ' VALUES (' + ','.join('?' for _ in columns) + ')', [[row[column] for column in columns] for row in rows])
                print(table, len(rows))
        if version == 1:
            for path in migrations[1:]:
                database.executescript(path.read_text())
        for name in objects:
            (out / 'objects' / name).write_bytes(source.read('objects/' + name))
        if database.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise ValueError('Database integrity check failed')
        with (out / 'rows.sql').open('w', encoding='utf8') as result:
            for line in database.iterdump():
                if line.startswith('INSERT INTO "') and line.split('"')[1] in base | extra:
                    result.write(line + '\n')
    finally:
        database.close()
print('Offline restore complete. Verify content, identities, row counts and files before any hosting migration.')
