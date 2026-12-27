-- Times that were missing: when a phone signed in, how much a reader has sent today, and the moment of a deletion.

-- A sign-in ends a year after it began, however often it is used. Those from before this file began 180 days before their last day.
ALTER TABLE session ADD COLUMN began_day INTEGER NOT NULL DEFAULT 0; -- counted from 1970-01-01
UPDATE session SET began_day = last_day - 180;

-- How many records a reader has sent on the last day with any: one account may not use up what the database may write in a day.
ALTER TABLE profile_sent ADD COLUMN day INTEGER NOT NULL DEFAULT 0; -- counted from 1970-01-01
ALTER TABLE profile_sent ADD COLUMN day_records INTEGER NOT NULL DEFAULT 0;

-- Whoever sets the database back has to know which deletions came after that moment: a reader may have come back since (docs/STACK.md).
ALTER TABLE deleted_reader ADD COLUMN at INTEGER NOT NULL DEFAULT 0; -- milliseconds since 1970-01-01 UTC
UPDATE deleted_reader SET at = (day + 1) * 86400000;

-- Which look somebody chose and what the hedgehog was called before stay on the phone from now on.
DELETE FROM profile_record WHERE kind = 'fact' AND record ->> 'what' IN ('look.changed', 'companion.renamed');
