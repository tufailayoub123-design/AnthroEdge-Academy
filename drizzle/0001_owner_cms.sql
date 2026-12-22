-- Additive upgrade: existing files, students, examinations and resource IDs are retained.
CREATE TABLE cms_documents(id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('page','theme','course')),slug TEXT NOT NULL,title TEXT NOT NULL,draft TEXT NOT NULL,revision INTEGER NOT NULL,published TEXT,published_revision INTEGER,scheduled TEXT,scheduled_revision INTEGER,due INTEGER,archived INTEGER NOT NULL DEFAULT 0,review TEXT NOT NULL DEFAULT 'draft',updated INTEGER NOT NULL,updated_by TEXT NOT NULL,UNIQUE(kind,slug));
--> statement-breakpoint
CREATE TABLE cms_revisions(document TEXT NOT NULL,revision INTEGER NOT NULL,data TEXT NOT NULL,created INTEGER NOT NULL,author TEXT NOT NULL,PRIMARY KEY(document,revision));
--> statement-breakpoint
CREATE TABLE cms_permissions(uid TEXT PRIMARY KEY,permissions TEXT NOT NULL DEFAULT '[]',approval INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
INSERT INTO cms_permissions SELECT id,'["notes","mocks","questions","media"]',1 FROM people WHERE role='editor';
--> statement-breakpoint
CREATE TABLE cms_invites(email TEXT PRIMARY KEY,permissions TEXT NOT NULL,approval INTEGER NOT NULL,expires INTEGER NOT NULL,created_by TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE cms_media(file TEXT PRIMARY KEY,folder TEXT NOT NULL DEFAULT '',bytes INTEGER,archived INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
INSERT INTO cms_media(file) SELECT id FROM uploads WHERE purpose='material';
--> statement-breakpoint
CREATE TABLE cms_enrolments(uid TEXT NOT NULL,product TEXT NOT NULL,expires INTEGER NOT NULL,revoked INTEGER NOT NULL DEFAULT 0,created_by TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(uid,product));
--> statement-breakpoint
CREATE TABLE resource_publications(resource TEXT PRIMARY KEY,version INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO resource_publications SELECT id,current FROM resources WHERE state='published';
--> statement-breakpoint
CREATE TABLE resource_schedules(resource TEXT PRIMARY KEY,version INTEGER NOT NULL,due INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO resource_schedules SELECT id,current,due FROM resources WHERE state='scheduled';
--> statement-breakpoint
CREATE INDEX cms_due ON cms_documents(due) WHERE due IS NOT NULL;
