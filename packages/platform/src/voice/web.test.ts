// The web body keeps the promises of the kit in a browser that is made up. No browser of the tests has a voice.
import { describe, expect, it, vi } from "vitest";
import { BENCH_VOICES, VOICE_KIT, type VoiceBench } from "./test/kit.ts";
import { type BrowserSpeech, createWebVoice } from "./web.ts";

/** A browser that says one utterance after the other, when it is told to. */
function createMadeUpBrowser() {
  const own = BENCH_VOICES.map(({ id, name, language }) => ({
    voiceURI: id,
    name,
    lang: language.replace("-", "_"), // as Android writes it
    localService: true,
    default: false,
  }));
  const served = { ...own[0], voiceURI: "served", localService: false };
  const voices = [...own, served] as readonly SpeechSynthesisVoice[];
  const events = new EventTarget();
  let known: readonly SpeechSynthesisVoice[] = [];
  let queue: SpeechSynthesisUtterance[] = [];
  const begin = (): void => {
    queue[0]?.dispatchEvent(new Event("start"));
  };
  const stopAll = (error: string): void => {
    const stopped = queue;
    queue = [];
    for (const each of stopped) each.dispatchEvent(Object.assign(new Event("error"), { error }));
  };
  const speech: BrowserSpeech = {
    synthesis: {
      getVoices: () => {
        if (known.length === 0) {
          queueMicrotask(() => {
            known = voices;
            events.dispatchEvent(new Event("voiceschanged"));
          });
        }
        return [...known];
      },
      speak: (utterance) => {
        queue.push(utterance);
        if (queue.length === 1) begin();
      },
      cancel: () => {
        stopAll("canceled");
      },
      resume: () => undefined,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    },
    createUtterance: (text) => Object.assign(new EventTarget(), { text }) as never,
  };
  return { speech, stopAll, queue: () => queue, begin };
}

function createBench(): VoiceBench {
  const { speech, stopAll, queue, begin } = createMadeUpBrowser();
  return {
    body: createWebVoice(speech),
    saying: () => queue()[0]?.text,
    finish: () => {
      queue().shift()?.dispatchEvent(new Event("end"));
      begin();
    },
    fail: () => {
      stopAll("synthesis-failed");
    },
    interrupt: () => {
      stopAll("interrupted");
    },
  };
}

describe("the web body", () => {
  it.each(VOICE_KIT)("$promise", ({ run }) => run(createBench()));

  it("has no voices where the browser cannot speak, or never names one", async () => {
    expect(await createWebVoice(undefined).voices()).toEqual([]);
    vi.useFakeTimers();
    const { speech } = createMadeUpBrowser();
    const mute = { ...speech, synthesis: { ...speech.synthesis, getVoices: () => [] } };
    const asked = createWebVoice(mute).voices();
    await vi.runAllTimersAsync();
    expect(await asked).toEqual([]);
    vi.useRealTimers();
  });

  it("fails every piece where the browser cannot speak", () => {
    const failed = vi.fn();
    const hears = { began: vi.fn(), ended: vi.fn(), failed, interrupted: vi.fn() };
    const [voice] = BENCH_VOICES;
    if (voice) {
      createWebVoice(undefined).begin(hears).say({ id: "1", text: "One", voice, speed: 1 });
    }
    expect(failed).toHaveBeenCalledWith("1");
  });
});
