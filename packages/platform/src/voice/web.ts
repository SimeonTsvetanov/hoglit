// The body for a browser: the Web Speech API. The browser asks the device for its voices, and some browsers add voices of a
// server, which are left out here.
import type { Speaker, SpokenPiece, Voice, VoiceHears, VoicePort } from "./port.ts";

/** What of the browser is used. */
export interface BrowserSpeech {
  readonly synthesis: Pick<
    SpeechSynthesis,
    "getVoices" | "speak" | "cancel" | "resume" | "addEventListener" | "removeEventListener"
  >;
  readonly createUtterance: (text: string) => SpeechSynthesisUtterance;
}

/** Browsers fetch the list when it is asked for the first time. One without voices never says so. */
const LIST_WAIT_MS = 1500;

/** Waits until the browser knows its voices. */
async function waitForVoices({ synthesis }: BrowserSpeech): Promise<void> {
  if (synthesis.getVoices().length > 0) return;
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const done = (): void => {
    resolve(undefined);
  };
  const timer = setTimeout(done, LIST_WAIT_MS);
  synthesis.addEventListener("voiceschanged", done);
  await promise;
  clearTimeout(timer);
  synthesis.removeEventListener("voiceschanged", done);
}

/** Speaks through this browser until it ends. */
function beginOn({ synthesis, createUtterance }: BrowserSpeech, hears: VoiceHears): Speaker {
  // Kept until they are said: a browser may throw an utterance away that nobody holds, and its events with it.
  const waiting = new Map<string, SpeechSynthesisUtterance>();
  let isEnded = false;

  function hush(): void {
    if (waiting.size === 0) return;
    waiting.clear(); // first, because `cancel` tells each of them that it has failed
    synthesis.cancel();
  }

  function say({ id, text, voice, speed }: SpokenPiece): void {
    if (isEnded) return;
    const utterance = createUtterance(text);
    utterance.voice = synthesis.getVoices().find(({ voiceURI }) => voiceURI === voice.id) ?? null;
    utterance.lang = voice.language;
    utterance.rate = speed;
    const isMine = (): boolean => waiting.get(id) === utterance;
    utterance.addEventListener("start", () => {
      if (isMine()) hears.began(id);
    });
    utterance.addEventListener("end", () => {
      if (!isMine()) return;
      waiting.delete(id);
      hears.ended(id);
    });
    utterance.addEventListener("error", ({ error }) => {
      if (!isMine()) return;
      hush();
      if (error === "interrupted" || error === "canceled") hears.interrupted();
      else hears.failed(id);
    });
    waiting.set(id, utterance);
    // A voice that another page has paused would say nothing.
    if (waiting.size === 1) synthesis.resume();
    synthesis.speak(utterance);
  }

  function end(): void {
    hush();
    isEnded = true;
  }

  return { say, hush, end };
}

function findBrowserSpeech(): BrowserSpeech | undefined {
  if (!("speechSynthesis" in globalThis)) return undefined;
  return {
    synthesis: globalThis.speechSynthesis,
    createUtterance: (text) => new SpeechSynthesisUtterance(text),
  };
}

/**
 * Creates the web body.
 *
 * @param speech - That of the browser. A browser without it has no voices.
 */
export function createWebVoice(speech: BrowserSpeech | undefined = findBrowserSpeech()): VoicePort {
  let last: Speaker | undefined;
  return {
    voices: async () => {
      if (speech === undefined) return [];
      await waitForVoices(speech);
      const voices = speech.synthesis.getVoices().filter(({ localService }) => localService);
      return voices.map(({ voiceURI, name, lang }): Voice => {
        // Android writes "bg_BG".
        return { id: voiceURI, name, language: lang.replaceAll("_", "-") };
      });
    },
    begin: (hears) => {
      last?.end();
      last = speech === undefined ? createMute(hears) : beginOn(speech, hears);
      return last;
    },
  };
}

/** Without any speech every piece fails. */
function createMute(hears: VoiceHears): Speaker {
  return {
    say: ({ id }) => {
      hears.failed(id);
    },
    hush: () => undefined,
    end: () => undefined,
  };
}
