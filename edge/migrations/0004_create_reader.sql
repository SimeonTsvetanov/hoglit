-- Everybody who has a profile, under the scrambled account number of the other tables. It answers two questions: how many readers
-- there are, as long as sign-in is not open to everybody; and which profile nobody has used for so long that it has to go.
CREATE TABLE reader (
  account       TEXT NOT NULL PRIMARY KEY,
  last_used_day INTEGER NOT NULL -- counted from 1970-01-01, and right to about a week
) STRICT, WITHOUT ROWID;
