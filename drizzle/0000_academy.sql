CREATE TABLE people(id TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('owner','editor','evaluator','student')), joined INTEGER NOT NULL, active INTEGER DEFAULT 1);
--> statement-breakpoint
CREATE UNIQUE INDEX single_owner ON people(role) WHERE role='owner';
--> statement-breakpoint
CREATE TABLE resources(id TEXT PRIMARY KEY, kind TEXT NOT NULL, current INTEGER NOT NULL, state TEXT NOT NULL, due INTEGER DEFAULT 0, changed INTEGER NOT NULL, fingerprint TEXT UNIQUE);
--> statement-breakpoint
CREATE INDEX publishing ON resources(state,due,kind);
--> statement-breakpoint
CREATE TABLE versions(resource TEXT NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(resource,version));
--> statement-breakpoint
CREATE TABLE attempts(id TEXT PRIMARY KEY, uid TEXT NOT NULL, resource TEXT NOT NULL, version INTEGER NOT NULL, mode TEXT NOT NULL, started INTEGER NOT NULL, deadline INTEGER NOT NULL, finished INTEGER, answers TEXT NOT NULL DEFAULT '{}', selected TEXT, score TEXT, seq INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE INDEX student_history ON attempts(uid,started);
--> statement-breakpoint
CREATE UNIQUE INDEX one_active ON attempts(uid,resource,mode) WHERE finished IS NULL;
--> statement-breakpoint
CREATE TABLE private_state(uid TEXT, k TEXT, data TEXT, changed INTEGER, PRIMARY KEY(uid,k));
--> statement-breakpoint
CREATE TABLE submissions(id TEXT PRIMARY KEY, uid TEXT, resource TEXT, version INTEGER, started INTEGER, modified INTEGER, state TEXT, evaluator TEXT, content TEXT, file TEXT, grade TEXT, previous TEXT);
--> statement-breakpoint
CREATE INDEX queue ON submissions(evaluator,state);
--> statement-breakpoint
CREATE INDEX writing_history ON submissions(uid,modified);
--> statement-breakpoint
CREATE TABLE settings(k TEXT PRIMARY KEY,data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE uploads(id TEXT PRIMARY KEY, uid TEXT, type TEXT, filename TEXT, purpose TEXT, created INTEGER);
--> statement-breakpoint
CREATE TABLE tickets(id TEXT PRIMARY KEY, uid TEXT, file TEXT, expires INTEGER, download INTEGER);
--> statement-breakpoint
CREATE INDEX expiry ON tickets(expires);
--> statement-breakpoint
CREATE TABLE inbox(id TEXT PRIMARY KEY, kind TEXT, uid TEXT, message TEXT, context TEXT, created INTEGER, resolved INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, action TEXT, target TEXT, created INTEGER);
--> statement-breakpoint
CREATE INDEX timeline ON events(created,action);
--> statement-breakpoint
CREATE TABLE throttle(k TEXT PRIMARY KEY, hits INTEGER, expires INTEGER);
--> statement-breakpoint
CREATE TABLE orders(id TEXT PRIMARY KEY,uid TEXT,product TEXT,amount INTEGER,expires INTEGER,state TEXT,payment TEXT UNIQUE,created INTEGER);
