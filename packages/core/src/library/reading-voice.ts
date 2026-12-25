// The voice that reads aloud. Why it is stored: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import { defineRecord, type RecordKind, refusalOf, type SchemasOf } from "../contracts/index.ts";

/** Who reads a language aloud, and how fast. Its id is the language without a country, such as "en": no voice speaks two. */
export interface ReadingVoice {
  /** The device's name for the voice. Missing while the device chooses, and of no use on another one. */
  readonly voiceId?: string | undefined;
  /** 1 is how the voice speaks by itself. */
  readonly speed: number;
}

const VOICE_REFUSAL = refusalOf("voiceId", "a text with at least one character");
const SPEED_REFUSAL = refusalOf("speed", "a number above 0");

/** The kind `readingVoice`. */
export const READING_VOICE: RecordKind<ReadingVoice> = defineRecord({
  name: "readingVoice",
  version: 27,
  fields: {
    voiceId: z.optional(z.string(VOICE_REFUSAL).check(z.minLength(1, VOICE_REFUSAL))),
    speed: z.number(SPEED_REFUSAL).check(z.gt(0, SPEED_REFUSAL)),
  } satisfies SchemasOf<ReadingVoice>,
});
