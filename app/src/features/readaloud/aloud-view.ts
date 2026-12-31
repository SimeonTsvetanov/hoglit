// What a reader sees of a book that is read aloud.
import type { Failure } from "@app/core/contracts";
import type { SleepTimer } from "../../shell/sound/index.ts";

/** What the buttons and the sheet draw. Never changed: a new one takes its place. */
export interface AloudView {
  readonly isSpeaking: boolean;
  /** It is to speak, and nothing can be heard yet: a voice of ours needs a moment for its first sentence. */
  readonly isWaiting: boolean;
  /** The language of the chapter that is read. Missing until its text was read. */
  readonly language: string | undefined;
  readonly sleep: SleepTimer | undefined;
  /** Why the voice stopped, or why the place is not kept. */
  readonly failure: Failure | undefined;
}

/** Before anything was read. */
export const SILENT_VIEW: AloudView = {
  isSpeaking: false,
  isWaiting: false,
  language: undefined,
  sleep: undefined,
  failure: undefined,
};
