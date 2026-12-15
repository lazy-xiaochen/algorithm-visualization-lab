CREATE TABLE owner (
  id INTEGER PRIMARY KEY CHECK (id=1),
  github_id TEXT NOT NULL UNIQUE
);
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES owner(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE oauth (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
CREATE INDEX oauth_expiry ON oauth(expires);
CREATE TABLE attempts (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX attempts_expiry ON attempts(expires);

-- A failed assertion aborts the whole D1 batch, including dependent writes.
CREATE TABLE assertions (ok INTEGER NOT NULL CONSTRAINT version_match CHECK(ok=1));
CREATE TRIGGER clear_assert AFTER INSERT ON assertions BEGIN
  DELETE FROM assertions;
END;
CREATE TABLE site (
  id INTEGER PRIMARY KEY CHECK(id=1),
  revision TEXT NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL
);
INSERT INTO site VALUES(1,'initial','AlgoLab','');

-- Two independent snapshots. A private edit never changes the public snapshot.
CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('notes','articles','practice','series','timeline','projects','about')),
  version TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN (0,1)),
  live TEXT CHECK(live IS NULL OR json_valid(live)),
  draft TEXT CHECK(draft IS NULL OR json_valid(draft)),
  published INTEGER,
  CHECK(live IS NOT NULL OR draft IS NOT NULL),
  CHECK((live IS NULL) = (published IS NULL)),
  CHECK((kind='about') = (id='about'))
);
CREATE INDEX entries_public ON entries(kind, json_extract(live,'$.day') DESC)
  WHERE deleted=0 AND live IS NOT NULL;
CREATE INDEX entries_admin ON entries(deleted,updated DESC);
CREATE INDEX categories ON entries(kind,json_extract(live,'$.category')) WHERE deleted=0;
CREATE TABLE tags (
  entry TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY(entry,tag)
);
CREATE INDEX tagged ON tags(tag,entry);
CREATE TABLE links (
  entry TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  target TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  PRIMARY KEY(entry,target),
  CHECK(entry<>target)
);
CREATE INDEX incoming ON links(target,entry);

CREATE TABLE study (
  id INTEGER PRIMARY KEY CHECK(id=1),
  version TEXT NOT NULL,
  preferences TEXT NOT NULL CHECK(json_valid(preferences)),
  working_map TEXT CHECK(working_map IS NULL OR json_valid(working_map))
);
INSERT INTO study VALUES(1,'initial','{"locale":"zh","language":"Python","dark":false}',NULL);
CREATE TABLE progress (
  topic TEXT PRIMARY KEY,
  recent INTEGER,
  complete INTEGER,
  favorite INTEGER,
  note TEXT CHECK(length(note)<=5000)
);
CREATE TABLE exercises (
  exercise TEXT PRIMARY KEY,
  solved INTEGER,
  mistake INTEGER
);
CREATE TABLE experiments (
  time INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 60),
  data TEXT NOT NULL CHECK(json_valid(data))
);
