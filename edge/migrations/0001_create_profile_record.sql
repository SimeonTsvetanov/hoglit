-- The records of every profile. A released migration is never edited: a change is the next file.
--
-- The account comes first in the key. So two readers can have a record with the same kind and id (the same book has the
-- same fingerprint on every phone), and every query for one reader finds only that reader's part of the table.
CREATE TABLE profile_record (
  account TEXT NOT NULL, -- the scrambled account number; the key that scrambles it is not in this database
  kind    TEXT NOT NULL, -- the name of the kind, as in core.contracts
  id      TEXT NOT NULL,
  record  TEXT NOT NULL CHECK (json_valid(record)), -- as the app sent it, with the fields the server does not know
  PRIMARY KEY (account, kind, id)
) STRICT;
