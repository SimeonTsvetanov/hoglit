// Who may have a profile. Sign-in opens to few first, and the server alone decides that: an app can be changed by whoever has it.
import type { Database, Query } from "../database.ts";
import type { Reader } from "../sign-in.ts";

/** What admitting a reader needs. */
interface Door {
  readonly database: Database;
  /** The day, counted from 1970-01-01. */
  readonly today: number;
  /** How many readers there may be. */
  readonly mostReaders: number;
  /** Whether a new reader may come in: the invitation was right, or nobody needs one. */
  readonly isInvited: boolean;
}

/**
 * The statement that lets a reader in who has a profile, or an invited one while there is room.
 *
 * It is one statement, so two who come at the same moment cannot both get the last place. Who is not let in gets no row in
 * `reader`, and nothing is stored about them.
 */
export function admitting({ account }: Reader, { database, ...door }: Door): Query {
  return database
    .prepare(
      `INSERT INTO reader (account, last_used_day) SELECT ?1, ?2
       WHERE (?4 = 1 AND (SELECT count(*) FROM reader WHERE account <> ?1) < ?3) OR EXISTS (SELECT 1 FROM reader WHERE account = ?1)
       ON CONFLICT (account) DO UPDATE SET last_used_day = excluded.last_used_day`,
    )
    .bind(account, door.today, door.mostReaders, door.isInvited ? 1 : 0);
}
