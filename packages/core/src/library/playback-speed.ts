// How fast a listener wants a recording. Why it is stored: docs/adr/001-what-a-reader-keeps.md. Only the player writes it, but
// "Delete my reading history" has to find it, and what a feature owns can be imported by nobody else.
import * as z from "zod/mini";
import { defineRecord, type RecordKind, refusalOf, type SchemasOf } from "../contracts/index.ts";

/** How fast a recording is played. Its id is that of the edition, because every voice wants a speed of its own. */
export interface PlaybackSpeed {
  /** 1 is the speed of the recording. */
  readonly speed: number;
}

const REFUSAL = refusalOf("speed", "a number above 0");

/** The kind `playbackSpeed`. */
export const PLAYBACK_SPEED: RecordKind<PlaybackSpeed> = defineRecord({
  name: "playbackSpeed",
  version: 16,
  fields: { speed: z.number(REFUSAL).check(z.gt(0, REFUSAL)) } satisfies SchemasOf<PlaybackSpeed>,
});
