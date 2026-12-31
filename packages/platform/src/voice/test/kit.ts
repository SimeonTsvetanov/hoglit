// The kit of the voice port: what every body promises, whatever speaks. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { SpokenPiece, Voice, VoiceHears, VoicePort } from "../port.ts";

/** One device, and the body that speaks on it. */
export interface VoiceBench {
  readonly body: VoicePort;
  /** The text that the device says now. */
  readonly saying: () => string | undefined;
  /** Lets the device say it to its end, and begin with the next one. */
  readonly finish: () => void;
  /** Lets it fail in the middle of it. */
  readonly fail: () => void;
  /** Lets a call come in. */
  readonly interrupt: () => void;
  /** Waits until a body that needs a moment has done what it was told. */
  readonly settle?: () => Promise<void>;
  /** What the body names, when it brings voices of its own. The first one speaks. */
  readonly voices?: readonly Voice[];
}

/** The voices that a bench has, and one more that speaks through a server where the device tells the two apart. */
export const BENCH_VOICES: readonly Voice[] = [
  { id: "daria", name: "Daria", language: "bg-BG" },
  { id: "emma", name: "Emma", language: "en-GB" },
];

/** Returns what makes the pieces of a check. */
const piecesFor =
  ({ voices = BENCH_VOICES }: VoiceBench) =>
  (id: string): SpokenPiece => {
    const [voice] = voices;
    if (voice === undefined) throw new Error("Give the bench a voice.");
    return { id, text: `Text ${id}`, voice, speed: 1 };
  };

const nothing = (): Promise<void> => Promise.resolve();

function writeDown(calls: string[]): VoiceHears {
  return {
    began: (id) => calls.push(`began ${id}`),
    ended: (id) => calls.push(`ended ${id}`),
    failed: (id) => calls.push(`failed ${id}`),
    interrupted: () => calls.push("interrupted"),
  };
}

function expectSame(what: string, found: unknown, wanted: unknown): void {
  if (JSON.stringify(found) !== JSON.stringify(wanted)) {
    throw new Error(`${what}: ${JSON.stringify(found)} and not ${JSON.stringify(wanted)}.`);
  }
}

/**
 * Everything a voice body promises.
 *
 * @example
 * it.each(VOICE_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const VOICE_KIT: readonly KitCheck<VoiceBench>[] = [
  {
    promise: "names the voices that speak on the device itself",
    run: async ({ body, voices = BENCH_VOICES }: VoiceBench): Promise<void> => {
      expectSame("It named", await body.voices(), voices);
    },
  },
  {
    promise: "says one piece behind the other, and tells when each begins and ends",
    run: async (bench: VoiceBench): Promise<void> => {
      const { body, saying, finish, settle = nothing } = bench;
      const piece = piecesFor(bench);
      const calls: string[] = [];
      const speaker = body.begin(writeDown(calls));
      speaker.say(piece("1"));
      speaker.say(piece("2"));
      await settle();
      expectSame("It says", saying(), "Text 1");
      finish();
      await settle();
      expectSame("Behind it, it says", saying(), "Text 2");
      finish();
      await settle();
      expectSame("It told", calls, ["began 1", "ended 1", "began 2", "ended 2"]);
    },
  },
  {
    promise: "is silent at once, tells nothing more of what it was to say, and can begin again",
    run: async (bench: VoiceBench): Promise<void> => {
      const { body, saying, finish, settle = nothing } = bench;
      const piece = piecesFor(bench);
      const calls: string[] = [];
      const speaker = body.begin(writeDown(calls));
      speaker.say(piece("1"));
      speaker.say(piece("2"));
      await settle();
      speaker.hush();
      await settle();
      expectSame("Hushed, it says", saying(), undefined);
      speaker.say(piece("3"));
      await settle();
      finish();
      await settle();
      expectSame("It told", calls, ["began 1", "began 3", "ended 3"]);
    },
  },
  {
    promise: "tells a failure once, and says none of the pieces behind it",
    run: async (bench: VoiceBench): Promise<void> => {
      const { body, saying, fail, settle = nothing } = bench;
      const piece = piecesFor(bench);
      const calls: string[] = [];
      const speaker = body.begin(writeDown(calls));
      speaker.say(piece("1"));
      speaker.say(piece("2"));
      await settle();
      fail();
      await settle();
      expectSame("After a failure it says", saying(), undefined);
      expectSame("It told", calls, ["began 1", "failed 1"]);
    },
  },
  {
    promise: "tells that the device took the sound",
    run: async (bench: VoiceBench): Promise<void> => {
      const { body, saying, interrupt, settle = nothing } = bench;
      const piece = piecesFor(bench);
      const calls: string[] = [];
      body.begin(writeDown(calls)).say(piece("1"));
      await settle();
      interrupt();
      await settle();
      expectSame("Interrupted, it says", saying(), undefined);
      expectSame("It told", calls, ["began 1", "interrupted"]);
    },
  },
  {
    promise: "says and tells nothing once it has ended, also because another stretch began",
    run: async (bench: VoiceBench): Promise<void> => {
      const { body, saying, settle = nothing } = bench;
      const piece = piecesFor(bench);
      const calls: string[] = [];
      const first = body.begin(writeDown(calls));
      first.say(piece("1"));
      await settle();
      const second = body.begin(writeDown([]));
      first.say(piece("2"));
      await settle();
      expectSame("After another began, it says", saying(), undefined);
      second.say(piece("3"));
      second.end();
      second.say(piece("4"));
      await settle();
      expectSame("After its end it says", saying(), undefined);
      expectSame("It told", calls, ["began 1"]);
    },
  },
];
