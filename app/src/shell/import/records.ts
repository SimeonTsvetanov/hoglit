// What an import remembers beside the book. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "@app/core/contracts";
import * as z from "zod/mini";

/**
 * A file on its way to the shelf, under a random id. It is there from before the first byte is read until the book is on
 * the shelf or the reader knows why not. So one that is left over nearly always names what a crash has interrupted. It can
 * also be one that could not be removed, or that of a refused book whose records could not be taken back.
 */
export interface Arrival {
  /** The name of the file as it was given, which can be empty: the only one there is before the file was opened. */
  readonly name: string;
  /** Its size. The app can end between "every byte is kept" and "their fingerprint is noted": the size then finds them. */
  readonly bytes: number;
  /** Its place among the files of its import, from 1. They are taken in this order, so it tells which one was under way. */
  readonly number: number;
  /** Whether it was refused, and nothing of it is left. The app can end before the reader hears of that. */
  readonly isRefused: boolean;
  /** The fingerprint of its bytes. Missing until all of them are kept. */
  readonly editionId?: string | undefined;
}

/** Says that the browser was asked to keep the data. There is one such record, `app`, and it is not there before that. */
export interface PersistenceRequest {
  /** Where the last question was asked. After installing the answer can be another one, so it is worth a second one. */
  readonly askedIn: "tab" | "installedApp";
}

/** The storage step that began both kinds: the version of a kind is the number of its last step. */
const IMPORT_STEP = 8;

/** The kind `arrival`. */
export const ARRIVAL: RecordKind<Arrival> = defineRecord({
  name: "arrival",
  version: IMPORT_STEP,
  fields: {
    name: z.string(refusalOf("name", "a text, which may be empty")),
    bytes: wholeNumberField("bytes", { min: 0 }),
    number: wholeNumberField("number", { min: 1 }),
    isRefused: z.boolean(refusalOf("isRefused", "true or false")),
    editionId: z.optional(filledTextField("editionId")),
  } satisfies SchemasOf<Arrival>,
});

/** The kind `persistenceRequest`. */
export const PERSISTENCE_REQUEST: RecordKind<PersistenceRequest> = defineRecord({
  name: "persistenceRequest",
  version: IMPORT_STEP,
  fields: {
    askedIn: z.enum(["tab", "installedApp"], refusalOf("askedIn", '"tab" or "installedApp"')),
  } satisfies SchemasOf<PersistenceRequest>,
});
