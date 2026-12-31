// The voices of the device, which read a text aloud.
import { definePort, type Port, type Result } from "@app/core/contracts";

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

/** What {@link MoreVoices} are asked to come with. */
export interface VoicesOnTheirWay {
  /** Gets how much of them is here, from 0 to 1. */
  readonly onProgress: (part: number) => void;
  /** Stops them. What has come whole stays, and is not fetched again. */
  readonly signal: AbortSignal;
}

/** Voices of our own, which the reader can have beside those of the device. They speak on the device too. */
export interface MoreVoices {
  /** They are there before they are here, so that a reader can choose. Those that are here are among the `voices` of the port. */
  readonly voices: readonly Voice[];
  /** What the reader has to fetch, once. */
  readonly bytes: number;
  readonly areHere: () => Promise<boolean>;
  /** Fetches them from our own server. Returns false when they were stopped. */
  readonly bring: (way: VoicesOnTheirWay) => Promise<Result<boolean>>;
  readonly remove: () => Promise<void>;
  /** Returns the address of a few words that a voice says, for a reader who has not fetched them yet. */
  readonly sampleOf: (voice: Voice) => string;
  /** Guesses how many seconds of speech this device makes in one second. Below 1 there are gaps between the sentences. */
  readonly guessPace: () => Promise<number>;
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
  /** Voices of our own, for a body that has some. Missing before the first `voices`. */
  readonly more?: MoreVoices | undefined;
}

/** Stands for the voices of the device: a composition root binds a body to it. */
export const voicePort: Port<VoicePort> = definePort("platform.voice");

/** Our own voices. */
export interface OwnVoices {
  readonly more: MoreVoices;
  /** Speaks with them. */
  readonly body: VoicePort;
}
