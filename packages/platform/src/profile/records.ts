// What this device remembers of its profile. It holds the key to the profile, so it goes into no backup and to no server.
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "@app/core/contracts";
import type { Marks } from "@app/core/sync";
import * as z from "zod/mini";

/** The storage step that began it. */
const SIGNED_IN_STEP = 30;

/** Somebody is signed in here. There is no such record while nobody is. */
export interface SignedIn {
  /** What the server gave for the proof of Google. Whoever has it has the profile. */
  readonly session: string;
  /** The number of the last change on the server that has come in here. */
  readonly since: number;
  /** Of everything that this device and the server had in common then. */
  readonly marks: Marks;
  /** The newest storage step that a kind of the profile had then. A newer app asks for everything again, because it may understand more. */
  readonly step: number;
}

/** The id of the only record of {@link SIGNED_IN}. */
export const SIGNED_IN_ID = "app";

/** The kind `signedIn`. */
export const SIGNED_IN: RecordKind<SignedIn> = defineRecord({
  name: "signedIn",
  version: SIGNED_IN_STEP,
  fields: {
    session: filledTextField("session"),
    since: wholeNumberField("since", { min: 0 }),
    marks: z.record(z.string(), z.optional(z.string()), refusalOf("marks", "texts by their keys")),
    step: wholeNumberField("step", { min: 0 }),
  } satisfies SchemasOf<SignedIn>,
});
