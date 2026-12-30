// What a player is to those who use it, and what it needs. The one that we have is in player.ts.
import type { Failure, Recording } from "@app/core/contracts";
import type { RecordingSound } from "./recording-sound.ts";

/** What the player does now. Never changed: a new one takes its place. */
export interface PlayerState {
  /** Whether it plays, or will as soon as the sound is there. */
  readonly isPlaying: boolean;
  /** Seconds of the whole recording before the place. */
  readonly position: number;
  /** The chosen one. A pause can go by faster. */
  readonly speed: number;
  readonly sound: RecordingSound;
  /** Whether the last second was heard. It is over until somebody goes back. */
  readonly isAtEnd: boolean;
  /** Why it stopped by itself. */
  readonly failure: Failure | undefined;
}

/** One recording that can be heard. */
export interface Player {
  readonly current: () => PlayerState;
  /** Calls back after each change; while it plays, a few times a second. */
  readonly subscribe: (onChange: () => void) => () => void;
  readonly play: () => void;
  readonly pause: () => void;
  /** Goes to a second of the recording, playing or not. */
  readonly goTo: (seconds: number) => void;
  readonly setSpeed: (speed: number) => void;
  /** Skips the pauses or makes the voice louder, from now on. */
  readonly setSound: (sound: RecordingSound) => void;
  /** 0 to 1. For fading out: how loud the book is, the reader sets on the device. */
  readonly setVolume: (volume: number) => void;
  /** Stops and lets go of the file. Nothing works after it. */
  readonly close: () => void;
}

/** What is played. */
export interface PlayerSource {
  readonly recording: Recording;
  /** The original file, or the address of one that is a single sound. The browser reads from it what it plays. */
  readonly file: Blob | string;
  readonly startAt: number;
  readonly speed: number;
  readonly sound: RecordingSound;
}
