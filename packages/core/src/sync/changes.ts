// What is new on a device since it last agreed with the server, and in which pieces it goes there.
import type { StoredRecord } from "../contracts/index.ts";
import { keyOfChange, type Marks, markOf } from "./marks.ts";

/** One record that is new or another one than before, or the word that it is gone. */
export interface Change {
  /** The name of the kind. */
  readonly kind: string;
  readonly id: string;
  /** `null` when the reader has deleted it. */
  readonly record: StoredRecord | null;
}

/** As many records as the server takes at once. An installed app sends its pieces by this number, so it may only ever grow. */
export const RECORDS_IN_REQUEST = 200;

/** Everything of one kind on this device. */
export interface HeldRecords {
  /** The name of the kind. */
  readonly kind: string;
  /**
   * The records are facts. One that both sides have is the same for ever, also when another device has sent it under a number of
   * its own for the book: else two devices would correct each other without end.
   */
  readonly areFacts?: boolean | undefined;
  /** In the form in which they go away: `strip` and `renameBooks` of their rule have been at work. */
  readonly records: readonly StoredRecord[];
  /** The ids of those that nobody can read. They are here all the same, so nobody may take them for deleted. */
  readonly unread: readonly string[];
}

/**
 * Finds what the server does not know yet. What is gone comes first: another device that catches up in between would else have the
 * sum of a deleted history beside the sessions that it stands for, and take them out of it.
 *
 * @param marks - Of everything that both sides had when they last agreed. What has a mark and is no longer here was deleted.
 */
export function findChanges(held: readonly HeldRecords[], marks: Marks): readonly Change[] {
  const here = new Set(
    held.flatMap(({ kind, records, unread }) =>
      [...records.map(({ id }) => id), ...unread].map((id) => keyOfChange(kind, id)),
    ),
  );
  const changed = held.flatMap(({ kind, records, areFacts }) =>
    records
      .filter((record) => {
        const mark = marks[keyOfChange(kind, record.id)];
        return areFacts === true && mark !== GONE ? mark === undefined : mark !== markOf(record);
      })
      .map((record) => ({ kind, id: record.id, record })),
  );
  const kinds = new Set(held.map(({ kind }) => kind));
  const deleted = Object.keys(marks).flatMap((key) => {
    const colon = key.indexOf(":");
    const kind = key.slice(0, colon);
    // Another version of the app may have left the mark of a kind that this one does not know.
    if (here.has(key) || !kinds.has(kind) || marks[key] === GONE) return [];
    return [{ kind, id: key.slice(colon + 1), record: null }];
  });
  return [...deleted, ...changed];
}

/** The mark of what both sides know to be deleted. */
export const GONE: string = markOf(null);

/** How large a piece may be. */
export interface PieceLimits {
  /** The most records of one piece. */
  readonly most: number;
  /** The most bytes of its JSON. */
  readonly bytes: number;
  /** Counts the bytes of a text as it travels. A letter of Bulgarian takes two. */
  readonly measure: (text: string) => number;
}

/**
 * Divides changes into pieces that a server takes. A record that alone is too large for one stays on the device: it is then as
 * if there were no server.
 *
 */
export function divideChanges(
  changes: readonly Change[],
  { most, bytes, measure }: PieceLimits,
): readonly (readonly Change[])[] {
  const pieces: Change[][] = [];
  let size = bytes;
  for (const change of changes) {
    const own = measure(JSON.stringify(change)) + 1; // and the comma behind it
    if (own > bytes) continue;
    const last = pieces.at(-1);
    if (last === undefined || last.length >= most || size + own > bytes) {
      pieces.push([change]);
      size = own;
    } else {
      last.push(change);
      size += own;
    }
  }
  return pieces;
}
