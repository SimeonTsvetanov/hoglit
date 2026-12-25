// Plays the parts of a recording one after the other as one timeline, on one `<audio>` of the browser. That element goes on
// playing while the screen is off and the page is not in front, which a sound graph of our own (Web Audio) does not promise.
import {
  createSubscribers,
  type Failure,
  type Recording,
  type Subscribers,
} from "@app/core/contracts";
import { clampSecond, findPart, startOfPart } from "./timeline.ts";

/** The slowest and the fastest speed, with the pitch kept. */
export const SPEEDS = { least: 0.5, most: 3 } as const;

/** What the player does now. Never changed: a new one takes its place. */
export interface PlayerState {
  /** Whether it plays, or will as soon as the sound is there. */
  readonly isPlaying: boolean;
  /** Seconds of the whole recording before the place. */
  readonly position: number;
  readonly speed: number;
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
}

const keepSpeed = (speed: number): number => Math.min(Math.max(SPEEDS.least, speed), SPEEDS.most);

/**
 * Opens a recording at a second. It is silent until `play`, which a browser wants to come from a tap the first time.
 *
 * @param sound - The element that plays. Tests give their own.
 */
export function openPlayer(source: PlayerSource, sound: HTMLAudioElement = new Audio()): Player {
  const player = new AudioPlayer(source, sound);
  return {
    current: () => player.state,
    subscribe: player.subscribers.add,
    play: () => {
      player.play();
    },
    pause: () => {
      player.pause();
    },
    goTo: (seconds) => {
      player.goTo(seconds);
    },
    setSpeed: (speed) => {
      player.setSpeed(speed);
    },
    setVolume: (volume) => {
      sound.volume = Math.min(Math.max(0, volume), 1);
    },
    close: () => {
      player.close();
    },
  };
}

/** The part that the element has, and its address. */
interface LoadedPart {
  readonly part: number;
  readonly address: string;
}

class AudioPlayer {
  readonly subscribers: Subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the player failed. Repair it:", cause);
  });
  state: PlayerState;
  readonly #recording: Recording;
  readonly #file: Blob | string;
  readonly #sound: HTMLAudioElement;
  readonly #hearing = new AbortController();
  #loaded: LoadedPart | undefined;

  constructor({ recording, file, startAt, speed }: PlayerSource, sound: HTMLAudioElement) {
    this.#recording = recording;
    this.#file = file;
    this.#sound = sound;
    this.state = {
      isPlaying: false,
      position: clampSecond(recording, startAt),
      speed: keepSpeed(speed),
      isAtEnd: false,
      failure: undefined,
    };
    sound.preservesPitch = true;
    sound.preload = "auto";
    this.#listen();
    this.#load();
  }

  play(): void {
    if (this.#hearing.signal.aborted) return;
    const position = this.state.isAtEnd ? 0 : this.state.position;
    const isElsewhere = this.state.isAtEnd || this.#loaded === undefined;
    this.#change({ isPlaying: true, isAtEnd: false, failure: undefined, position });
    if (isElsewhere) this.#load();
    this.#start();
  }

  pause(): void {
    if (!this.state.isPlaying) return;
    this.#change({ isPlaying: false });
    this.#sound.pause();
  }

  goTo(seconds: number): void {
    if (this.#hearing.signal.aborted) return;
    this.#change({ position: clampSecond(this.#recording, seconds), isAtEnd: false });
    this.#load();
    if (this.state.isPlaying) this.#start();
  }

  setSpeed(speed: number): void {
    this.#change({ speed: keepSpeed(speed) });
    this.#giveSpeed();
  }

  close(): void {
    this.#hearing.abort();
    this.#sound.pause();
    this.state = { ...this.state, isPlaying: false };
    this.#sound.removeAttribute("src");
    this.#sound.load(); // so that the browser lets go of the file
    this.#unload();
  }

  #change(own: Partial<PlayerState>): void {
    this.state = { ...this.state, ...own };
    this.subscribers.callAll();
  }

  #listen(): void {
    const { signal } = this.#hearing;
    const hear = (name: string, listener: () => void): void => {
      this.#sound.addEventListener(name, listener, { signal });
    };
    hear("timeupdate", () => {
      this.#hearTime();
    });
    hear("ended", () => {
      this.#hearEnd();
    });
    // The device paused it: a call, another app that plays, a headset that was pulled out.
    hear("pause", () => {
      if (!this.#sound.ended && this.state.isPlaying) this.#change({ isPlaying: false });
    });
    hear("error", () => {
      this.#hearFailure();
    });
  }

  /** Gives the element the part in which the place lies, unless it has it already, and goes to the second. */
  #load(): void {
    const { part, seconds } = findPart(this.#recording, this.state.position);
    if (this.#loaded?.part !== part) {
      const before = this.#loaded?.address;
      const { from, to, mediaType } = this.#recording.parts[part] ?? { from: 0, to: 0 };
      const address =
        typeof this.#file === "string"
          ? this.#file
          : URL.createObjectURL(this.#file.slice(from, to, mediaType));
      this.#loaded = { part, address };
      this.#sound.src = address;
      if (before !== undefined) URL.revokeObjectURL(before);
      this.#giveSpeed(); // because a new source begins at the speed that is the element's own
    }
    this.#sound.currentTime = seconds;
  }

  #unload(): void {
    if (this.#loaded !== undefined) URL.revokeObjectURL(this.#loaded.address);
    this.#loaded = undefined;
  }

  #giveSpeed(): void {
    this.#sound.defaultPlaybackRate = this.state.speed;
    this.#sound.playbackRate = this.state.speed;
  }

  #start(): void {
    this.#sound.play().catch((cause: unknown) => {
      // An `AbortError` is only the answer to a pause or a new source, and a failure of the file comes as `error` too. What is
      // left is a browser that wants a tap first: then it waits, and Play is there to be pressed.
      if (cause instanceof DOMException && cause.name === "NotAllowedError") {
        this.#change({ isPlaying: false });
      }
    });
  }

  #hearTime(): void {
    if (this.#loaded === undefined || this.#sound.readyState === 0 || this.#sound.seeking) return;
    const { part } = this.#loaded;
    // A file can be a little longer than it says. The time then waits for the next part.
    const inPart = Math.min(this.#sound.currentTime, this.#recording.parts[part]?.seconds ?? 0);
    const position = startOfPart(this.#recording, part) + inPart;
    if (position !== this.state.position) this.#change({ position });
  }

  #hearEnd(): void {
    const next = (this.#loaded?.part ?? 0) + 1;
    if (next >= this.#recording.parts.length) {
      this.#change({ isPlaying: false, position: this.#recording.seconds, isAtEnd: true });
      return;
    }
    this.#change({ position: startOfPart(this.#recording, next) });
    this.#load();
    if (this.state.isPlaying) this.#start();
  }

  #hearFailure(): void {
    if (this.#loaded === undefined) return;
    const cause = this.#sound.error?.message;
    this.#unload(); // so that the next try begins with a new address
    this.#change({ isPlaying: false, failure: { code: "SOUND_NOT_PLAYED", cause } });
  }
}
