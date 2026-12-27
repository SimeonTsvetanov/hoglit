// Who is signed in on which phone. A session is a text only the phone knows; the database holds its scrambled form, so
// that nobody who reads the database can sign in with it.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import { scrambled, unguessable } from "./bytes.ts";
import { admitting } from "./readers.ts";

/** A phone that does not ask for this many days is signed out. Every use begins the days anew. */
export const SESSION_DAYS = 180;

/** After this many days somebody signs in anew, however often the phone was used: a key that was taken unseen does not last for ever. */
export const LONGEST_SESSION_DAYS = 365;

/** On how many devices one reader can be signed in. */
export const MOST_SESSIONS = 10;

/** The end is only moved when it has come this much nearer, so that not every request writes. */
const DAYS_BETWEEN_WRITES = 7;

const DAY = 24 * 60 * 60 * 1000;
const dayOf = (now: number): number => Math.floor(now / DAY);

const sessionRow = z.nullable(z.object({ account: z.string(), last_day: z.number() }));

/** The database and the time in milliseconds. */
interface SessionTools {
  readonly database: Database;
  readonly now: number;
}

/** What letting somebody in needs. */
interface EntryTools extends SessionTools {
  readonly mostReaders: number;
  readonly isInvited: boolean;
}

/**
 * Lets a reader in and begins a session. Sessions that have ended are removed, and of more than {@link MOST_SESSIONS} the one that was
 * not used for the longest time.
 *
 * It is one step: a profile that is deleted at the same moment is either gone before, and begins anew, or goes with this session.
 *
 * @returns the text the phone keeps, or `undefined` when this reader is not let in. Nothing is stored then.
 */
export async function beginSession(
  reader: Reader,
  { database, now, mostReaders, isInvited }: EntryTools,
): Promise<string | undefined> {
  const session = unguessable();
  const id = await scrambled(session);
  const today = dayOf(now);
  const { account } = reader;
  const [, , begun] = await database.batch([
    database
      .prepare("DELETE FROM session WHERE last_day < ?1 OR began_day < ?2")
      .bind(today, today - LONGEST_SESSION_DAYS),
    admitting(reader, { database, today, mostReaders, isInvited }),
    database
      .prepare(
        `INSERT INTO session (scrambled, account, last_day, began_day) SELECT ?1, ?2, ?3, ?4
         WHERE EXISTS (SELECT 1 FROM reader WHERE account = ?2) RETURNING account`,
      )
      .bind(id, account, today + SESSION_DAYS, today),
    database
      .prepare(
        `DELETE FROM session WHERE account = ?1 AND scrambled <> ?2 AND scrambled NOT IN (
           SELECT scrambled FROM session WHERE account = ?1 AND scrambled <> ?2 ORDER BY last_day DESC, began_day DESC LIMIT ?3)`,
      )
      .bind(account, id, MOST_SESSIONS - 1),
  ]);
  return begun?.results.length === 1 ? session : undefined;
}

/** Returns the reader of a session, or `undefined` when there is none or it has ended. */
export async function readerOfSession(
  session: string,
  { database, now }: SessionTools,
): Promise<Reader | undefined> {
  const id = await scrambled(session);
  const row = z.parse(
    sessionRow,
    await database
      .prepare(
        "SELECT account, last_day FROM session WHERE scrambled = ?1 AND last_day >= ?2 AND began_day >= ?3",
      )
      .bind(id, dayOf(now), dayOf(now) - LONGEST_SESSION_DAYS)
      .first(),
  );
  if (row === null) return undefined;
  const lastDay = dayOf(now) + SESSION_DAYS;
  if (lastDay - row.last_day >= DAYS_BETWEEN_WRITES) {
    await database
      .prepare("UPDATE session SET last_day = ?2 WHERE scrambled = ?1")
      .bind(id, lastDay)
      .run();
    await database
      .prepare("UPDATE reader SET last_used_day = ?2 WHERE account = ?1")
      .bind(row.account, dayOf(now))
      .run();
  }
  return { account: row.account };
}

/** Ends one session: this phone is signed out, the reader's others are not. */
export async function endSession(session: string, database: Database): Promise<void> {
  await database
    .prepare("DELETE FROM session WHERE scrambled = ?1")
    .bind(await scrambled(session))
    .run();
}

/** Ends every session of a reader: all of their phones are signed out, also one that was lost. */
export async function endAllSessions({ account }: Reader, database: Database): Promise<void> {
  await database.prepare("DELETE FROM session WHERE account = ?1").bind(account).run();
}
