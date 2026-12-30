// Plays the parts of a recording one after the other as one timeline, on one `<audio>` of the browser. That element goes on
// playing while the screen is off and the page is not in front. A sound graph (sound-path.ts) does not promise that, so its sound
// goes through one only when the listener wants something that needs it.
import { createPauseListener } from "./listen-for-pauses.ts";
import { clampLouder, type RecordingSound } from "./recording-sound.ts";
import { leadSound, type SoundPath } from "./sound-path.ts";
import { clampSpeed } from "./speeds.ts";
import { createSubscribers, type Recording, type Subscribers } from "@app/core/contracts";
import type { Player, PlayerSource, PlayerState } from "./player-contract.ts";
import { clampSecond, findPart, startOfPart } from "./timeline.ts";

/** What plays, and what leads its sound through the tools of the browser. Tests give their own. */
interface Instruments {
  readonly sound: HTMLAudioElement;
  readonly lead: (sound: HTMLAudioElement) => SoundPath;
}

/** How fast a pause goes by. Beyond 4 the browser is silent, and nothing would say that the voice is back. */
const PAUSE_SPEED = 4;

/**
 * Opens a recording at a second. It is silent until `play`, which a browser wants to come from a tap the first time.
 *
 * @param instruments - What plays. Tests give their own.
 */
export function openPlayer(
  source: PlayerSource,
  instruments: Instruments = { sound: new Audio(), lead: leadSound },
): Player {
  const player = new AudioPlayer(source, instruments);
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
    setSound: (sound) => {
      player.setSound(sound);
    },
    setVolume: (volume) => {
      instruments.sound.volume = Math.min(Math.max(0, volume), 1);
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
  readonly #lead: Instruments["lead"];
  readonly #pauses = createPauseListener({
    measure: () => this.#measure(),
    onChange: (isInPause) => {
      this.#isInPause = isInPause;
      this.#giveSpeed();
    },
  });
  #loaded: LoadedPart | undefined;
  #path: SoundPath | undefined;
  #isInPause = false;

  constructor(
    { recording, file, startAt, speed, sound: wanted }: PlayerSource,
    { sound, lead }: Instruments,
  ) {
    this.#recording = recording;
    this.#file = file;
    this.#sound = sound;
    this.#lead = lead;
    this.state = {
      isPlaying: false,
      position: clampSecond(recording, startAt),
      speed: clampSpeed(speed),
      sound: clampSound(wanted),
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
    this.#change({ speed: clampSpeed(speed) });
    this.#giveSpeed();
  }

  setSound(sound: RecordingSound): void {
    this.#change({ sound: clampSound(sound) });
    this.#giveSound();
  }

  close(): void {
    this.#hearing.abort();
    this.#sound.pause();
    this.state = { ...this.state, isPlaying: false };
    this.#pauses.listen(false);
    this.#path?.close();
    this.#sound.removeAttribute("src");
    this.#sound.load(); // so that the browser lets go of the file
    this.#unload();
  }

  #change(own: Partial<PlayerState>): void {
    this.state = { ...this.state, ...own };
    this.#pauses.listen(this.state.isPlaying && this.state.sound.skipsSilence);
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
    this.#pauses.startAnew();
  }

  #unload(): void {
    if (this.#loaded !== undefined) URL.revokeObjectURL(this.#loaded.address);
    this.#loaded = undefined;
  }

  #giveSpeed(): void {
    this.#sound.defaultPlaybackRate = this.state.speed;
    this.#sound.playbackRate = this.#isInPause ? PAUSE_SPEED : this.state.speed;
  }

  /** Not before the first sound: a browser lets nothing through that was built without a tap. */
  #giveSound(): void {
    const { isPlaying, sound } = this.state;
    if (isPlaying && (sound.skipsSilence || sound.louderBy > 0)) {
      this.#path ??= this.#lead(this.#sound);
    }
    this.#path?.lift(sound.louderBy);
    if (isPlaying) this.#path?.open();
  }

  /** A sound that fades out would end in silence, and one that is still on its way is none yet. */
  #measure(): number | undefined {
    const { volume, seeking, readyState } = this.#sound;
    const isHeard = volume === 1 && !seeking && readyState > 2;
    return isHeard ? this.#path?.measure() : undefined;
  }

  #start(): void {
    this.#giveSound();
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

const clampSound = ({ skipsSilence, louderBy }: RecordingSound): RecordingSound => ({
  skipsSilence,
  louderBy: clampLouder(louderBy),
});
