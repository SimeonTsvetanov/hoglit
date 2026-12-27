// Everything on this device that belongs to the profile, in the form in which it goes away.
import type { FactKind, RecordKind, Result, Stored, StoredRecord } from "@app/core/contracts";
import { BOOK_NUMBER, bookNumberFrom, isBookNumber, type NameOfBook } from "@app/core/sessions";
import {
  BOOK_LIST_CHOICE,
  booksNamedIn,
  type HeldRecords,
  JOIN_RULES,
  type JoinRule,
} from "@app/core/sync";
import type { RecordList, StoragePort } from "../storage/index.ts";

/** What {@link lookAround} finds. */
export interface Surroundings {
  /** One entry for every kind of the profile. The choice about the list of books is the first: it lets the books in on the server. */
  readonly held: readonly HeldRecords[];
  /** The reader lets the server keep the list of books. */
  readonly isListKept: boolean;
}

/** The kinds that tell which books somebody has. */
export const LIST_KINDS: ReadonlySet<string> = new Set(
  JOIN_RULES.filter(({ isBookList }) => isBookList).map(({ kind }) => kind.name),
);

const inOrder = JOIN_RULES.toSorted(
  (one, other) =>
    Number(other.kind.name === BOOK_LIST_CHOICE.name) -
    Number(one.kind.name === BOOK_LIST_CHOICE.name),
);

/** Lists all of it. A book that was read and has no number yet gets one. */
export async function lookAround(storage: StoragePort): Promise<Result<Surroundings>> {
  const lists = new Map<string, RecordList<object>>();
  for (const { kind } of inOrder) {
    const listed = await storage.list(kind);
    if (!listed.ok) return listed;
    lists.set(kind.name, listed.value);
  }
  const numbered = await numberBooks(storage, lists);
  if (!numbered.ok) return numbered;
  // The new numbers go along with the reading that they stand in.
  const numbers = await storage.list(BOOK_NUMBER);
  if (!numbers.ok) return numbers;
  lists.set(BOOK_NUMBER.name, numbers.value);
  const listOf = <Fields>({ name }: RecordKind<Fields> | FactKind<Fields>): RecordList<Fields> =>
    // because every list was asked for with the kind under whose name it stands
    (lists.get(name) ?? { records: [], unread: [] }) as RecordList<Fields>;
  return {
    ok: true,
    value: {
      held: inOrder.map((rule) => {
        const { records, unread } = listOf(rule.kind);
        return {
          kind: rule.kind.name,
          areFacts: rule.kind.keeps === "all",
          records: records
            .filter((record) => rule.isOfProfile?.(record) ?? true)
            .map((record) => goingAway(rule, record, numbered.value)),
          unread: unread.map(({ id }) => id),
        };
      }),
      isListKept: listOf(BOOK_LIST_CHOICE).records.some(({ isKept }) => isKept),
    },
  };
}

/** Puts a record into the form in which it goes away. */
export function goingAway(
  { strip, renameBooks }: JoinRule<object>,
  record: Stored<object>,
  nameOf: NameOfBook,
): StoredRecord {
  const renamed = renameBooks?.(record, nameOf) ?? record;
  return strip?.(renamed) ?? renamed;
}

/** Gives a number to every book that a record names, and returns the way to it. */
async function numberBooks(
  storage: StoragePort,
  lists: ReadonlyMap<string, RecordList<object>>,
): Promise<Result<NameOfBook>> {
  const known = await storage.list(BOOK_NUMBER);
  if (!known.ok) return known;
  const numbers = new Map(known.value.records.map(({ id, standsFor }) => [standsFor, id]));
  const named = JOIN_RULES.flatMap((rule) =>
    (lists.get(rule.kind.name)?.records ?? []).flatMap((record) => booksNamedIn(rule, record)),
  );
  for (const book of new Set(named)) {
    if (isBookNumber(book) || numbers.has(book)) continue;
    const number = bookNumberFrom(crypto.randomUUID());
    const added = await storage.add(BOOK_NUMBER, number, { standsFor: book });
    if (!added.ok) return added;
    numbers.set(book, number);
  }
  return { ok: true, value: (book) => numbers.get(book) ?? book };
}
