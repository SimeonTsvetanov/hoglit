// The voices of the device, which read a text aloud.
import { definePort, type Port } from "@app/core/contracts";

/** One voice. */
export interface Voice {
  /** The device's own name for it, which stays the same. */
  readonly id: string;
  /** What a person can tell it by. */
  readonly name: string;
  /** A language tag, such as "bg-BG". */
  readonly language: string;
}

/** Something to say: a sentence, as a rule. */
export interface SpokenPiece {
  /** Told back by {@link VoiceHears}. No two pieces of one speaker have the same. */
  readonly id: string;
  readonly text: string;
  /** The voice that says it. */
  readonly voice: Voice;
  /** 1 is how the voice speaks by itself. */
  readonly speed: number;
}

/** What a speaker tells. About a piece that was hushed it tells nothing more. */
export interface VoiceHears {
  /** The first word of a piece can be heard. */
  readonly began: (id: string) => void;
  /** The last word of a piece was said. */
  readonly ended: (id: string) => void;
  /** The device could not say a piece, and says none of those behind it. */
  readonly failed: (id: string) => void;
  /** The device needs the sound for something else, such as a call, and was hushed for it. */
  readonly interrupted: () => void;
}

/** One stretch of reading aloud, until `end`. */
export interface Speaker {
  /** Says a piece behind those that were given before, without a gap. */
  readonly say: (piece: SpokenPiece) => void;
  /** Is silent at once, and forgets every piece. */
  readonly hush: () => void;
  /** Hushes for good, and gives the voice back to the device. */
  readonly end: () => void;
}

/**
 * Reads aloud with the voices of the device. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @remarks
 * Only voices that speak on the device itself are named: any other would send the book to a server, and this app sends
 * nothing to anyone.
 *
 * @example
 * const [voice] = await port.voices();
 * const speaker = port.begin({ began, ended, failed, interrupted });
 * speaker.say({ id: "1", text: "Alice was beginning to get very tired.", voice, speed: 1 });
 */
export interface VoicePort {
  /** Returns the voices that are on the device now. Empty when it has none, or cannot speak. Never rejects. */
  readonly voices: () => Promise<readonly Voice[]>;
  /** Begins a stretch. One that began before is ended. Ask for the `voices` first: before that a body may say nothing. */
  readonly begin: (hears: VoiceHears) => Speaker;
  /**
   * Opens the place of the device where a voice is added, outside the app. Whoever comes back asks for the `voices` again.
   * Missing where no app may open it, as in a browser, and before the first `voices`. Never rejects.
   */
  readonly openSettings?: (() => Promise<void>) | undefined;
}

/** Stands for the voices of the device: a composition root binds a body to it. */
export const voicePort: Port<VoicePort> = definePort("platform.voice");
