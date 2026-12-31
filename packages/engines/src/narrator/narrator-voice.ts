// The body of the voice port that speaks with the six voices: it makes the sound of what is to be said, one part ahead of the
// ear, and plays it. Every promise it keeps is in the kit of the port.
import type { Failure, Result } from "@app/core/contracts";
import type { Speaker, SpokenPiece, VoiceHears, VoicePort } from "@app/platform/voice";
import type { Narrator } from "./open-narrator.ts";
import type { ClipPlayer } from "./play-clip.ts";
import { NARRATOR_VOICES, numberOfVoice } from "./voices.ts";

/** Above it the networks swallow sounds: the rest of the speed is left to the player. */
const FASTEST_MADE = 1.4;

/** So many sentences stay made: whoever goes on after a pause, or steps back, hears them at once. */
const KEPT_PIECES = 6;

/** What the body needs. */
export interface NarratorTools {
  /** Opens the networks, or nothing when their files are not on the device. */
  readonly open: () => Promise<Narrator | undefined>;
  readonly createPlayer: () => ClipPlayer;
}

/** The sound of a piece, part by part. A part that is still made is a promise. */
type Clips = readonly Promise<Result<Blob>>[];

/** Creates the body. The networks are opened with the first piece, and closed with the end of the stretch. */
export function createNarratorVoice(tools: NarratorTools): VoicePort {
  let last: Speaker | undefined;
  return {
    voices: () => Promise.resolve(NARRATOR_VOICES),
    begin: (hears) => {
      last?.end();
      const speaker = new NarratorSpeaker(tools, hears);
      last = {
        say: (piece) => {
          speaker.say(piece);
        },
        hush: () => {
          speaker.hush();
        },
        end: () => {
          speaker.end();
        },
      };
      return last;
    },
  };
}

class NarratorSpeaker {
  readonly #tools: NarratorTools;
  readonly #hears: VoiceHears;
  readonly #player: ClipPlayer;
  #narrator: Promise<Narrator | undefined> | undefined;
  /** What is still to be said. The first one is said now. */
  #waiting: SpokenPiece[] = [];
  /** The sounds that were made, by what is said and how. The oldest goes first. */
  readonly #made = new Map<string, Promise<Result<Clips>>>();
  /** Counts the silences: what was asked for before the last one is not wanted any more. */
  #run = 0;
  #isSpeaking = false;
  #isEnded = false;

  constructor(tools: NarratorTools, hears: VoiceHears) {
    this.#tools = tools;
    this.#hears = hears;
    this.#player = tools.createPlayer();
  }

  say(piece: SpokenPiece): void {
    if (this.#isEnded) return;
    this.#waiting.push(piece);
    if (!this.#isSpeaking) void this.#speak();
  }

  hush(): void {
    this.#run += 1;
    this.#waiting = [];
    this.#isSpeaking = false;
    this.#player.hush();
  }

  end(): void {
    if (this.#isEnded) return;
    this.hush();
    this.#isEnded = true;
    this.#made.clear();
    this.#close();
  }

  /** Says one piece after the other until none waits. */
  async #speak(): Promise<void> {
    this.#isSpeaking = true;
    const run = this.#run;
    for (let piece = this.#waiting[0]; piece !== undefined; piece = this.#waiting[0]) {
      const isSaid = await this.#sayPiece(piece, run);
      if (run !== this.#run) return;
      if (!isSaid) {
        this.hush();
        this.#hears.failed(piece.id);
        return;
      }
      this.#waiting.shift();
      this.#hears.ended(piece.id);
      if (run !== this.#run) return; // who heard it may have wanted silence
    }
    this.#isSpeaking = false;
  }

  /** Says one piece. Returns false when it cannot be said. */
  async #sayPiece(piece: SpokenPiece, run: number): Promise<boolean> {
    const made = await this.#make(piece);
    if (run !== this.#run) return false;
    if (!made.ok) return false;
    const heard = { hasBegun: false };
    for (const [at, clip] of made.value.entries()) {
      const sound = await clip;
      if (run !== this.#run) return false;
      if (!sound.ok) {
        this.#startAnew(sound.error);
        return false;
      }
      if (at === made.value.length - 1) this.#makeNext();
      const isPlayed = await this.#play(sound.value, piece, () => {
        if (!heard.hasBegun) this.#hears.began(piece.id);
        heard.hasBegun = true;
      });
      if (!isPlayed || run !== this.#run) return false;
    }
    if (!heard.hasBegun) this.#hears.began(piece.id); // nothing in it can be heard, such as in "***"
    return true;
  }

  #play(clip: Blob, { speed }: SpokenPiece, began: () => void): Promise<boolean> {
    return new Promise((resolve) => {
      this.#player.play(clip, Math.max(1, speed / FASTEST_MADE), {
        began,
        ended: () => {
          resolve(true);
        },
        failed: (cause) => {
          console.warn("A sentence was not played:", cause);
          resolve(false);
        },
        interrupted: () => {
          this.hush();
          resolve(false);
          this.#hears.interrupted();
        },
      });
    });
  }

  /** Makes the piece behind the one that is said, so that no gap is heard between them. */
  #makeNext(): void {
    const next = this.#waiting[1];
    if (next !== undefined) void this.#make(next);
  }

  #make(piece: SpokenPiece): Promise<Result<Clips>> {
    const key = [piece.voice.id, piece.speed, piece.text].join("\n");
    const known = this.#made.get(key);
    if (known !== undefined) return known;
    const making = this.#makeClips(piece).then((made) => {
      if (!made.ok) this.#made.delete(key); // so that the next occasion tries again
      return made;
    });
    this.#made.set(key, making);
    const [oldest] = this.#made.keys();
    if (this.#made.size > KEPT_PIECES && oldest !== undefined) this.#made.delete(oldest);
    return making;
  }

  async #makeClips({ text, voice, speed }: SpokenPiece): Promise<Result<Clips>> {
    this.#narrator ??= this.#tools.open();
    const narrator = await this.#narrator;
    if (narrator === undefined) {
      this.#narrator = undefined;
      return { ok: false, error: { code: "VOICE_FAILED" } };
    }
    const parts = await narrator.read(text);
    if (!parts.ok) {
      this.#startAnew(parts.error);
      return parts;
    }
    const how = { voice: numberOfVoice(voice.id), speed: Math.min(speed, FASTEST_MADE) };
    return { ok: true, value: parts.value.map((part) => narrator.speak({ ...part, ...how })) };
  }

  /** Closes the networks after a failure, and forgets what they were making: the next piece opens them anew. */
  #startAnew(failure: Failure): void {
    if (this.#isEnded) return;
    console.warn("Our own voices have stopped:", failure);
    this.#close();
    this.#made.clear();
  }

  #close(): void {
    void this.#narrator?.then((narrator) => {
      narrator?.close();
    });
    this.#narrator = undefined;
  }
}
