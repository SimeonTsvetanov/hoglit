// What the reading screen remembers beside the place. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  type SchemasOf,
} from "@app/core/contracts";

/**
 * The mark of a book that is being opened and has not shown its first page yet. Each opening makes one under a random id. One
 * that is left over from an app that has ended names a book that ended it.
 */
export interface UnshownBook {
  /** The book of the edition: the reading screen is opened with it. */
  readonly bookId: string;
}

/** The kind `unshownBook`. Its version is the number of the storage step that begins it. */
export const UNSHOWN_BOOK: RecordKind<UnshownBook> = defineRecord({
  name: "unshownBook",
  version: 10,
  fields: { bookId: filledTextField("bookId") } satisfies SchemasOf<UnshownBook>,
});
