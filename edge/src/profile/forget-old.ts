// What nobody needs any more goes by itself. Cloudflare starts this once a day (`triggers` in wrangler.jsonc).
import type { Database } from "../database.ts";

/** A profile that nobody has used for this many days is deleted. The privacy page names the same time. */
export const UNUSED_PROFILE_DAYS = 730;

/** Longer than a phone stays signed in without being used (`SESSION_DAYS`): one that comes later begins from the start. */
export const DELETED_MARK_DAYS = 190;

/** As far back as Cloudflare can set a database at most: https://developers.cloudflare.com/d1/reference/time-travel/ */
export const DELETED_READER_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;

/** Deletes what is older than the times above. Running it twice does no harm. */
export async function forgetOld(database: Database, now: number): Promise<void> {
  const today = Math.floor(now / DAY);
  const unusedSince = today - UNUSED_PROFILE_DAYS;
  await database.batch([
    database
      .prepare(
        "DELETE FROM profile_record WHERE account IN (SELECT account FROM reader WHERE last_used_day < ?1)",
      )
      .bind(unusedSince),
    database
      .prepare(
        "DELETE FROM profile_sent WHERE account IN (SELECT account FROM reader WHERE last_used_day < ?1)",
      )
      .bind(unusedSince),
    database
      .prepare(
        "DELETE FROM session WHERE last_day < ?2 OR account IN (SELECT account FROM reader WHERE last_used_day < ?1)",
      )
      .bind(unusedSince, today),
    database.prepare("DELETE FROM reader WHERE last_used_day < ?1").bind(unusedSince),
    // Whatever belongs to nobody: no request can leave such a row, and if one ever does, it lies here for a day and not for ever.
    database.prepare(
      "DELETE FROM profile_record WHERE account NOT IN (SELECT account FROM reader)",
    ),
    database.prepare("DELETE FROM profile_sent WHERE account NOT IN (SELECT account FROM reader)"),
    database.prepare("DELETE FROM session WHERE account NOT IN (SELECT account FROM reader)"),
    // The newest change of a reader stays: the next number is counted from it, and no phone may see a number twice.
    database
      .prepare(
        `DELETE FROM profile_record WHERE deleted_day < ?1
         AND change < (SELECT max(change) FROM profile_record AS other WHERE other.account = profile_record.account)`,
      )
      .bind(today - DELETED_MARK_DAYS),
    database.prepare("DELETE FROM deleted_reader WHERE day < ?1").bind(today - DELETED_READER_DAYS),
  ]);
}
