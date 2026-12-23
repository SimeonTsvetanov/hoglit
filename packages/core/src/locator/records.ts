// The kind of record that remembers where a reader is. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import {
  defineRecord,
  type Locator,
  locatorField,
  type RecordKind,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";

/** Where the reader is in an edition. The id of the record is that of the edition, so there is one place for each. */
export interface Place {
  readonly locator: Locator;
  /** When the reader last turned a page, in milliseconds since 1970-01-01 UTC. Of two devices the later one wins. */
  readonly movedAt: number;
}

/** The storage step that began the places: the version of a kind is the number of its last step. */
const PLACES_STEP = 7;

/** The kind `place`. */
export const PLACE: RecordKind<Place> = defineRecord({
  name: "place",
  version: PLACES_STEP,
  fields: {
    locator: locatorField("locator"),
    movedAt: wholeNumberField("movedAt", { min: 0 }),
  } satisfies SchemasOf<Place>,
});
