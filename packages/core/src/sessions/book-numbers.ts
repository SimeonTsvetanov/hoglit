// A book has a random number on the server, because its id comes from the bytes of the file: whoever has the same file could
// find out by it what somebody reads. Who gives the numbers, and when the server gets to know whose they are: docs/PROFILE.md.
import {
  defineFact,
  type FactKind,
  filledTextField,
  type SchemasOf,
  type Session,
  type Stored,
} from "../contracts/index.ts";
import type { Fact } from "./records.ts";

/** The storage step that began the numbers. */
const BOOK_NUMBERS_STEP = 29;

/**
 * Says which book or edition a random number stands for. Its id is the number: `isBookNumber`.
 *
 * Reading goes to the server under such numbers. This record goes there only with the list of books, so without the consent of
 * the reader nobody but their own device can tell what was read.
 */
export interface BookNumber {
  /** The id of a book or of an edition. */
  readonly standsFor: string;
}

/** The kind `bookNumber`. A number never stands for another book later. */
export const BOOK_NUMBER: FactKind<BookNumber> = defineFact({
  name: "bookNumber",
  version: BOOK_NUMBERS_STEP,
  fields: { standsFor: filledTextField("standsFor") } satisfies SchemasOf<BookNumber>,
});

/** Gives the name under which a book goes away, by the id that it has on this device. */
export type NameOfBook = (id: string) => string;

const FORM = /^n-[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** Tells whether an id is a number of this kind, and not the fingerprint of a file. */
export const isBookNumber = (id: string): boolean => FORM.test(id);

/** Makes the number of a book. @param random - A random UUID. Core makes none itself. */
export const bookNumberFrom = (random: string): string => `n-${random}`;

/** Puts another name for the book into a session. */
export const renameInSession = (session: Stored<Session>, nameOf: NameOfBook): Stored<Session> => ({
  ...session,
  editionId: nameOf(session.editionId),
});

/** The names under which an event may carry the id of a book. */
const BOOK_DETAILS = ["bookId", "editionId"] as const;

/** Puts another name for the book into a fact, when it is about one. */
export function renameInFact(fact: Stored<Fact>, nameOf: NameOfBook): Stored<Fact> {
  const renamed = BOOK_DETAILS.flatMap((name) => {
    const id = fact.details[name];
    return typeof id === "string" ? [[name, nameOf(id)] as const] : [];
  });
  return renamed.length === 0
    ? fact
    : { ...fact, details: { ...fact.details, ...Object.fromEntries(renamed) } };
}

/** What {@link withKnownBooks} reads. */
interface Reading {
  readonly sessions: readonly Stored<Session>[];
  readonly facts: readonly Stored<Fact>[];
}

/**
 * Gives the reading that came from another device the books that it was in, as far as this device knows them. Whoever calculates
 * a number asks here first. The records themselves stay as they came, because a fact never changes.
 */
export function withKnownBooks<Records extends Reading>(
  records: Records,
  numbers: readonly Stored<BookNumber>[],
): Records {
  if (numbers.length === 0) return records;
  const known = new Map(numbers.map(({ id, standsFor }) => [id, standsFor]));
  const nameOf: NameOfBook = (id) => known.get(id) ?? id;
  return {
    ...records,
    sessions: records.sessions.map((session) =>
      known.has(session.editionId) ? renameInSession(session, nameOf) : session,
    ),
    facts: records.facts.map((fact) => renameInFact(fact, nameOf)),
  };
}
