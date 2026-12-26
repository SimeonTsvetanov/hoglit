// A mark is the short form of a record. A device remembers the mark of what it last had in common with the server, and later
// sees by it what has changed here since then. The record itself would take the same room twice.

/** The marks by {@link keyOfChange}. */
export type Marks = Readonly<Partial<Record<string, string>>>;

/** Names one record among all kinds. The name of a kind has no colon, so no two records share a name. */
export const keyOfChange = (kind: string, id: string): string => `${kind}:${id}`;

/**
 * Returns the mark of a record. Two records with the same content have the same one, in whatever order their fields stand.
 *
 * @remarks
 * It has 53 bits and protects nothing: it only answers whether one record is still what it was. That a change goes unseen
 * happens once in 9,000,000,000,000,000 changes.
 */
export function markOf(record: unknown): string {
  return hash(JSON.stringify(inOrder(record))).toString(36);
}

/** Puts the fields of every object into one order, and leaves out what JSON leaves out. */
function inOrder(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(inOrder);
  if (typeof value !== "object" || value === null) return value;
  const fields = Object.entries(value).toSorted(([one], [other]) => (one < other ? -1 : 1));
  return Object.fromEntries(fields.map(([name, field]) => [name, inOrder(field)]));
}

/** cyrb53 by bryc, which is in the public domain: https://github.com/bryc/code/blob/master/jshash/experimental/cyrb53.js. */
function hash(text: string): number {
  let [high, low] = [0xdeadbeef, 0x41c6ce57];
  for (let index = 0; index < text.length; index += 1) {
    const letter = text.charCodeAt(index);
    high = Math.imul(high ^ letter, 2654435761);
    low = Math.imul(low ^ letter, 1597334677);
  }
  high = Math.imul(high ^ (high >>> 16), 2246822507) ^ Math.imul(low ^ (low >>> 13), 3266489909);
  low = Math.imul(low ^ (low >>> 16), 2246822507) ^ Math.imul(high ^ (high >>> 13), 3266489909);
  return 4294967296 * (2097151 & low) + (high >>> 0);
}
