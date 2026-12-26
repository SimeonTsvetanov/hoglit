-- What makes it possible to forget. forget-old.ts reads all of it once a day.

-- The mark that a record was deleted is for the reader's other phones. After this day and some months no phone needs it.
ALTER TABLE profile_record ADD COLUMN deleted_day INTEGER; -- counted from 1970-01-01; NULL while the record is there
CREATE INDEX profile_record_by_deleted_day ON profile_record (deleted_day) WHERE deleted_day IS NOT NULL;

CREATE INDEX reader_by_last_used_day ON reader (last_used_day);

-- Who has deleted the profile in the last weeks, for one use: Cloudflare can set the whole database back to an earlier day, and that
-- would bring those profiles back. Whoever does it copies this table out first and deletes them again afterwards.
CREATE TABLE deleted_reader (
  account TEXT NOT NULL PRIMARY KEY, -- as in the other tables
  day     INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
