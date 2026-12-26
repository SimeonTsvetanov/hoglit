// Who is signed in on which phone. A session is a text only the phone knows; the database holds its scrambled form, so
// that nobody who reads the database can sign in with it.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import { scrambled, unguessable } from "./bytes.ts";

/** A phone that does not ask for this many days is signed out. Every use begins the days anew. */
export const SESSION_DAYS = 180;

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

/** Begins a session for a reader and returns the text the phone keeps. Sessions that have ended are removed. */
export async function beginSession(
  { account }: Reader,
  { database, now }: SessionTools,
): Promise<string> {
  const session = unguessable();
  await database.prepare("DELETE FROM session WHERE last_day < ?1").bind(dayOf(now)).run();
  await database
    .prepare("INSERT INTO session (scrambled, account, last_day) VALUES (?1, ?2, ?3)")
    .bind(await scrambled(session), account, dayOf(now) + SESSION_DAYS)
    .run();
  return session;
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
      .prepare("SELECT account, last_day FROM session WHERE scrambled = ?1 AND last_day >= ?2")
      .bind(id, dayOf(now))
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
