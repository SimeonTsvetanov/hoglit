// A device that says nothing by itself: a test lets each sentence begin and end. For tests only.
import type { SpokenPiece, VoiceHears, VoicePort } from "@app/platform/voice";

/** What a test does with it. */
interface MadeUpVoice {
  readonly port: VoicePort;
  /** What it was given and has not said yet, the oldest first. */
  readonly waiting: () => readonly SpokenPiece[];
  /** Says the oldest piece from its first word to its last. */
  readonly sayNext: () => Promise<void>;
  readonly tell: (what: "failed" | "interrupted") => void;
}

/** Lets everything run that waits for nothing but a promise. */
export const settle = (): Promise<void> =>
  new Promise((done) => {
    setTimeout(done, 0);
  });

/** Creates one. */
export function makeUpVoice(): MadeUpVoice {
  let waiting: SpokenPiece[] = [];
  let hears: VoiceHears | undefined;
  const empty = (): void => {
    waiting = [];
  };
  return {
    port: {
      voices: () => Promise.resolve([]),
      begin: (given) => {
        hears = given;
        return { say: (piece) => waiting.push(piece), hush: empty, end: empty };
      },
    },
    waiting: () => waiting,
    sayNext: async () => {
      const [piece] = waiting;
      if (piece === undefined) throw new Error("There is nothing to say.");
      hears?.began(piece.id);
      waiting = waiting.slice(1);
      hears?.ended(piece.id);
      await settle();
    },
    tell: (what) => {
      if (what === "interrupted") hears?.interrupted();
      else hears?.failed(waiting[0]?.id ?? "");
    },
  };
}
