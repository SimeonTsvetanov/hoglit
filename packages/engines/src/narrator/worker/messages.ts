// What the page and the worker of the voices say to each other. The page asks one thing after the other, and the worker answers in
// the same order.
import type { Result } from "@app/core/contracts";
import type { SpokenPart } from "../text/read-text.ts";

/** The files that make a voice: the program that runs networks, the lists of words, and the three networks. All are packed (gzip). */
export type VoiceFileName = "runtime" | "lists" | "stress" | "text" | "sound";

/** All of them. */
export type VoiceFiles = Readonly<Record<VoiceFileName, Blob>>;

/** One part of a text, and how it is said. */
export interface PartToSay extends SpokenPart {
  /** The number of the voice. */
  readonly voice: number;
  /** 1 is how the voice speaks by itself. */
  readonly speed: number;
}

/** What the page asks. */
export type NarratorOrder =
  /** Get ready. Every other order comes behind this one. */
  | { readonly kind: "open"; readonly files: VoiceFiles }
  /** Find out how a text is said. */
  | { readonly kind: "read"; readonly text: string }
  /** Make the sound of one part. */
  | { readonly kind: "speak"; readonly part: PartToSay };

/** What the worker answers: the parts to `read`, a WAV file to `speak`, and nothing to `open`. */
export type NarratorAnswer = Result<{
  readonly parts?: readonly SpokenPart[];
  readonly wave?: ArrayBuffer;
}>;
