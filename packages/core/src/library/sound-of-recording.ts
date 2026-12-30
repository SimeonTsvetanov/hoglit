// How a listener wants a recording to sound. Why it is stored: docs/adr/001-what-a-reader-keeps.md. It stands here for the same
// reason as the speed: playback-speed.ts.
import * as z from "zod/mini";
import {
  defineRecord,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";

/** What is done to the sound of a recording. Its id is that of the edition: one was recorded too quietly, and another was not. */
export interface KeptRecordingSound {
  /** Whether the pauses between the sentences go by faster. */
  readonly skipsSilence: boolean;
  /** By how many decibels a quiet voice is lifted. 0 leaves it as it is. */
  readonly louderBy: number;
}

/** The kind `recordingSound`. */
export const RECORDING_SOUND: RecordKind<KeptRecordingSound> = defineRecord({
  name: "recordingSound",
  version: 32,
  fields: {
    skipsSilence: z.boolean(refusalOf("skipsSilence", "true or false")),
    louderBy: wholeNumberField("louderBy", { min: 0 }),
  } satisfies SchemasOf<KeptRecordingSound>,
});
