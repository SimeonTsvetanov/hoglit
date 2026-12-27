// What a reader answered when versions up to 0.44 asked for the list of books in the profile. Since 0.45 the list stays on each
// device, and `feature.profile` writes a no once: docs/PROFILE.md.
import * as z from "zod/mini";
import {
  defineRecord,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";

/** The storage step that began it. */
const CHOICE_STEP = 29;

/** Whether the server may keep the list of books. Only a no is written now. */
export interface BookListChoice {
  readonly isKept: boolean;
  /** When the reader chose, in milliseconds since 1970-01-01 UTC. */
  readonly at: number;
  /** 1: the text that the reader was asked with (GDPR, Art. 7). 2: no text was shown, the app has ended the list by itself. */
  readonly text: number;
}

/** The id of the only record of {@link BOOK_LIST_CHOICE}. */
export const BOOK_LIST_CHOICE_ID = "app";

/** The kind `bookListChoice`. Without a record the answer is no. */
export const BOOK_LIST_CHOICE: RecordKind<BookListChoice> = defineRecord({
  name: "bookListChoice",
  version: CHOICE_STEP,
  fields: {
    isKept: z.boolean(refusalOf("isKept", "true or false")),
    at: wholeNumberField("at", { min: 0 }),
    text: wholeNumberField("text", { min: 1 }),
  } satisfies SchemasOf<BookListChoice>,
});
