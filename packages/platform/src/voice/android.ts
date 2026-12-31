// The body for the Android app: the voices that are installed on the phone, android/app/src/main/java/com/hoglit/app/voice. The
// web view of Android has no speech of its own.
import type { Speaker, SpokenPiece, Voice, VoiceHears, VoicePort } from "./port.ts";

/** What Kotlin tells of a piece, or of all. */
type ToldByPhone =
  | { readonly what: "began" | "ended" | "failed"; readonly id: string }
  | { readonly what: "interrupted" };

/** How a page calls Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface VoiceBridge {
  /** One call, one answer. */
  readonly nativePromise: (
    plugin: "Voice",
    method: "voices" | "say" | "hush" | "end" | "openSettings",
    options: object,
  ) => Promise<unknown>;
  /** One call that is answered again and again, or with `null` when it failed. */
  readonly nativeCallback: (
    plugin: "Voice",
    method: "begin",
    options: object,
    answer: (told: ToldByPhone | null) => void,
  ) => void;
}

/** Speaks through this bridge until it ends. */
function beginOn(bridge: VoiceBridge, hears: VoiceHears): Speaker {
  /** The pieces that are still to be said. What the phone tells of any other is late. */
  const waiting = new Set<string>();
  let isEnded = false;

  const fail = (id: string): void => {
    if (!waiting.has(id)) return;
    hush();
    hears.failed(id);
  };
  const call = (method: "hush" | "end"): void => {
    bridge.nativePromise("Voice", method, {}).catch((cause: unknown) => {
      console.warn("The phone did not end its voice:", cause);
    });
  };

  bridge.nativeCallback("Voice", "begin", {}, (told) => {
    if (isEnded || told === null) return;
    if (told.what === "interrupted") {
      waiting.clear(); // the phone is silent already
      hears.interrupted();
      return;
    }
    const { what, id } = told;
    if (!waiting.has(id)) return;
    if (what === "failed") {
      fail(id);
      return;
    }
    if (what === "ended") waiting.delete(id);
    hears[what](id);
  });

  function say({ id, text, voice, speed }: SpokenPiece): void {
    if (isEnded) return;
    waiting.add(id);
    const piece = { id, text, voice: voice.id, language: voice.language, speed };
    bridge.nativePromise("Voice", "say", piece).catch((cause: unknown) => {
      console.warn("The phone did not take a sentence:", cause);
      fail(id);
    });
  }

  function hush(): void {
    waiting.clear();
    call("hush");
  }

  function end(): void {
    if (isEnded) return;
    isEnded = true;
    waiting.clear();
    call("end");
  }

  return { say, hush, end };
}

/**
 * Creates the Android body.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 */
export function createAndroidVoice(bridge: VoiceBridge): VoicePort {
  let last: Speaker | undefined;
  return {
    voices: async () => {
      try {
        const answer = (await bridge.nativePromise("Voice", "voices", {})) as {
          readonly voices: readonly Voice[];
        };
        return answer.voices;
      } catch (cause) {
        console.warn("The phone did not name its voices:", cause);
        return [];
      }
    },
    begin: (hears) => {
      last?.end();
      last = beginOn(bridge, hears);
      return last;
    },
    openSettings: async () => {
      try {
        await bridge.nativePromise("Voice", "openSettings", {});
      } catch (cause) {
        console.warn("The phone did not open the settings of its voices:", cause);
      }
    },
  };
}
