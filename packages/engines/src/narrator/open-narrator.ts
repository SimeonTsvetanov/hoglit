// The way from the page to the worker of the voices.
import type { Failure, Result } from "@app/core/contracts";
import type { SpokenPart } from "./text/read-text.ts";
import type { NarratorAnswer, NarratorOrder, PartToSay, VoiceFiles } from "./worker/messages.ts";

/** What makes the sound of a text. */
export interface Narrator {
  /** Returns the parts of a text, each of which is made by itself. */
  readonly read: (text: string) => Promise<Result<readonly SpokenPart[]>>;
  /** Returns the sound of one part, as a WAV file. */
  readonly speak: (part: PartToSay) => Promise<Result<Blob>>;
  /** Frees its memory, some 200 MB. Who still waits gets a failure. */
  readonly close: () => void;
}

/** Written out in one piece, because Vite looks for these words to find the worker and build it. */
const startNarratorWorker = (): Worker =>
  new Worker(new URL("./worker/narrator-worker.ts", import.meta.url), { type: "module" });

const FAILED: Failure = { code: "VOICE_FAILED" };

/**
 * Opens it. What it is asked before it is ready waits.
 *
 * @param start - Starts the worker: a test gives one of its own.
 */
export function openNarrator(
  files: VoiceFiles,
  start: () => Worker = startNarratorWorker,
): Narrator {
  const worker = start();
  /** Who waits, the first one first: the worker answers in the order of the questions. */
  let waiting: ((answer: NarratorAnswer) => void)[] = [];
  let ended: Result<never> | undefined;
  const end = (error: Failure): void => {
    ended ??= { ok: false, error };
    worker.terminate();
    const left = waiting;
    waiting = [];
    for (const tell of left) tell(ended);
  };
  const ask = (order: NarratorOrder): Promise<NarratorAnswer> =>
    new Promise((resolve) => {
      if (ended !== undefined) {
        resolve(ended);
        return;
      }
      waiting.push(resolve);
      worker.postMessage(order);
    });
  worker.onmessage = ({ data }: MessageEvent<NarratorAnswer>) => {
    waiting.shift()?.(data);
  };
  worker.onerror = (event) => {
    event.preventDefault(); // it is told here, and is no error of the page
    end({ code: "VOICE_FAILED", cause: event.message });
  };
  void ask({ kind: "open", files }).then((opened) => {
    if (!opened.ok) end(opened.error);
  });
  return {
    read: async (text) => {
      const answer = await ask({ kind: "read", text });
      return answer.ok ? { ok: true, value: answer.value.parts ?? [] } : answer;
    },
    speak: async (part) => {
      const answer = await ask({ kind: "speak", part });
      if (!answer.ok) return answer;
      return {
        ok: true,
        value: new Blob([answer.value.wave ?? new ArrayBuffer()], { type: "audio/wav" }),
      };
    },
    close: () => {
      end(FAILED);
    },
  };
}
