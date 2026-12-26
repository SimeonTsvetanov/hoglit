// The names under which records are kept. Built here only, so that every body finds what another one wrote.
import { INTERNAL_ID } from "@app/core/contracts";

/** Stands between the parts of a key. An id may hold it too; a kind name may not. */
const SEPARATOR = ":";

/** What every key begins with, whatever its kind. */
export const EVERY_KEY = `${INTERNAL_ID}${SEPARATOR}`;

/**
 * Returns what the keys of one kind begin with: `<INTERNAL_ID>:<kind>:`.
 *
 * @throws An error when the name holds a colon: the records of the kind `a:b` would lie among those of the kind `a`.
 */
export function keyPrefixOf(kindName: string): string {
  if (kindName.includes(SEPARATOR)) {
    throw new Error(
      `The kind name "${kindName}" holds a colon, which ends a name in a key. Rename it.`,
    );
  }
  return `${EVERY_KEY}${kindName}${SEPARATOR}`;
}

/** Returns the full key of one record: `<INTERNAL_ID>:<kind>:<id>`. */
export function keyOf(kindName: string, id: string): string {
  return keyPrefixOf(kindName) + id;
}
