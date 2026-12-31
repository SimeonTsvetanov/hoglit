// A device that speaks without a sound: the browser of the tests has no voices. It needs a time for each letter, as a real one.
import type { SpokenPiece, Voice, VoiceHears, VoicePort } from "@app/platform/voice";

const VOICES: readonly Voice[] = [
  { id: "emma", name: "Emma", language: "en-GB" },
  { id: "en-us-x-tpf-local", name: "en-us-x-tpf-local", language: "en-US" },
  { id: "daria", name: "Daria", language: "bg-BG" },
];

/** What a spec does with the device. */
export interface VoiceControls {
  /** The sentence that is said now. */
  readonly saying: () => string | undefined;
  /** Every sentence that was begun, with the voice and the speed. */
  readonly said: () => readonly string[];
  /** How many milliseconds a letter takes. */
  readonly setPace: (ms: number) => void;
  /** Says what is said now to its end at once. */
  readonly finish: () => void;
  /** A call comes in. */
  readonly interrupt: () => void;
  /** Takes every voice off the device. The reader adds them again in its settings. */
  readonly removeVoices: () => void;
}

/** Makes the device. */
export function createMadeUpVoice(): {
  readonly port: VoicePort;
  readonly controls: VoiceControls;
} {
  let voices = VOICES;
  let msPerLetter = 70;
  let hears: VoiceHears | undefined;
  let waiting: SpokenPiece[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const said: string[] = [];

  function next(): void {
    const [piece] = waiting;
    if (piece === undefined) return;
    timer = setTimeout(finish, (piece.text.length * msPerLetter) / piece.speed);
    said.push(`${piece.voice.id} ${String(piece.speed)} ${piece.text}`);
    hears?.began(piece.id);
  }
  function finish(): void {
    const [piece] = waiting;
    clearTimeout(timer);
    waiting = waiting.slice(1);
    if (piece !== undefined) hears?.ended(piece.id);
    next();
  }
  function hush(): void {
    clearTimeout(timer);
    waiting = [];
  }

  return {
    port: {
      voices: () => Promise.resolve(voices),
      begin: (who) => {
        hears = who;
        return {
          say: (piece) => {
            waiting.push(piece);
            if (waiting.length === 1) next();
          },
          hush,
          end: hush,
        };
      },
      openSettings: () => {
        voices = VOICES;
        return Promise.resolve();
      },
    },
    controls: {
      saying: () => waiting[0]?.text,
      said: () => said,
      setPace: (ms) => {
        msPerLetter = ms;
      },
      finish,
      interrupt: () => {
        hush();
        hears?.interrupted();
      },
      removeVoices: () => {
        voices = [];
      },
    },
  };
}
