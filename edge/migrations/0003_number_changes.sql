-- Every record knows the number of its last change, counted for each reader from 1. A phone that names the last number it
-- has seen gets what came after it and nothing else.
ALTER TABLE profile_record ADD COLUMN change INTEGER NOT NULL DEFAULT 0;
CREATE INDEX profile_record_by_change ON profile_record (account, change);

-- How much a reader has sent in all. A limit on it keeps one account from filling the database.
CREATE TABLE profile_sent (
  account TEXT NOT NULL PRIMARY KEY, -- as in profile_record
  bytes   INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
