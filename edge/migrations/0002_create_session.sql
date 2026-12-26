-- Who is signed in on which phone. A phone holds a text nobody can guess; only its scrambled form (SHA-256) is here, so
-- this table lets nobody in.
CREATE TABLE session (
  scrambled TEXT NOT NULL PRIMARY KEY,
  account   TEXT NOT NULL, -- the scrambled account number, as in profile_record
  last_day  INTEGER NOT NULL -- the last day on which it is good, counted from 1970-01-01
) STRICT, WITHOUT ROWID;

-- For "forget this reader" and for removing what has ended.
CREATE INDEX session_by_account ON session (account);
CREATE INDEX session_by_last_day ON session (last_day);
