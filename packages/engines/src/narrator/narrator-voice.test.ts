// The body of our own voices keeps the promises of the port, over networks and a player that are made up.
import { VOICE_KIT, type VoiceBench } from "@app/platform/voice/kit";
import type { SpokenPiece, VoiceHears } from "@app/platform/voice";
import { describe, expect, it, vi } from "vitest";
import { createNarratorVoice } from "./narrator-voice.ts";
import type { Narrator } from "./open-narrator.ts";
import type { ClipHears } from "./play-clip.ts";
import { NARRATOR_VOICES } from "./voices.ts";

/** Lets everything run that waits for nothing but a promise. */
const settle = (): Promise<void> =>
  new Promise((done) => {
    setTimeout(done, 0);
  });

interface Clip {
  readonly text: string;
  readonly speed: number;
  readonly hears: ClipHears;
}

/** A narrator whose clips are only named, and a player that waits for the test. */
function createBench() {
  const texts = new Map<Blob, string>();
  const spoken: { readonly sounds: string; readonly voice: number; readonly speed: number }[] = [];
  let playing: Clip | undefined;
  let isBroken = false;
  const close = vi.fn();
  const open = vi.fn((): Promise<Narrator | undefined> =>
    Promise.resolve({
      read: (text) =>
        Promise.resolve({
          ok: true,
          value: text.split("|").map((sounds) => ({ sounds, pause: 0 })),
        }),
      speak: ({ sounds, voice, speed }) => {
        if (isBroken) return Promise.resolve({ ok: false, error: { code: "VOICE_FAILED" } });
        spoken.push({ sounds, voice, speed });
        const clip = new Blob();
        texts.set(clip, sounds);
        return Promise.resolve({ ok: true, value: clip });
      },
      close,
    }),
  );
  const body = createNarratorVoice({
    open,
    createPlayer: () => ({
      play: (clip, speed, hears) => {
        playing = { text: texts.get(clip) ?? "", speed, hears };
        hears.began();
      },
      hush: () => {
        playing = undefined;
      },
    }),
  });
  const tell = (what: "ended" | "failed" | "interrupted"): void => {
    const { hears } = playing ?? {};
    playing = undefined;
    hears?.[what](undefined);
  };
  return {
    bench: {
      body,
      settle,
      voices: NARRATOR_VOICES,
      saying: () => playing?.text,
      finish: () => {
        tell("ended");
      },
      fail: () => {
        tell("failed");
      },
      interrupt: () => {
        tell("interrupted");
      },
    } satisfies VoiceBench,
    open,
    close,
    spoken,
    playing: () => playing,
    breakNetworks: (isNow: boolean) => {
      isBroken = isNow;
    },
  };
}

const [WOMAN, MAN] = NARRATOR_VOICES;
if (WOMAN === undefined || MAN === undefined) throw new Error("There are six voices.");
const pieceOf = (id: string, more: Partial<SpokenPiece> = {}): SpokenPiece => ({
  id,
  text: id,
  voice: WOMAN,
  speed: 1,
  ...more,
});
const createHears = () =>
  ({ began: vi.fn(), ended: vi.fn(), failed: vi.fn(), interrupted: vi.fn() }) satisfies VoiceHears;

describe("the voices of our own", () => {
  it.each(VOICE_KIT)("$promise", async ({ run }) => {
    vi.spyOn(console, "warn").mockReturnValue();
    await run(createBench().bench);
  });

  it("make the next sentence while one is heard, and no more than that", async () => {
    const { bench, spoken } = createBench();
    const speaker = bench.body.begin(createHears());
    for (const id of ["1", "2", "3"]) speaker.say(pieceOf(id));
    await settle();
    expect(spoken.map(({ sounds }) => sounds)).toEqual(["1", "2"]);
  });

  it("say the parts of a sentence as one piece", async () => {
    const { bench } = createBench();
    const hears = createHears();
    bench.body.begin(hears).say(pieceOf("one|two"));
    await settle();
    bench.finish();
    await settle();
    expect(bench.saying()).toBe("two");
    expect(hears.ended).not.toHaveBeenCalled();
    bench.finish();
    await settle();
    expect(hears.began).toHaveBeenCalledOnce();
    expect(hears.ended).toHaveBeenCalledOnce();
  });

  it("do not make again what was heard a moment ago", async () => {
    const { bench, spoken } = createBench();
    const speaker = bench.body.begin(createHears());
    speaker.say(pieceOf("1"));
    await settle();
    speaker.hush();
    speaker.say(pieceOf("1"));
    await settle();
    expect(bench.saying()).toBe("1");
    expect(spoken).toHaveLength(1);
  });

  it("leave a high speed to the player in part, and speak with the voice that was asked for", async () => {
    const { bench, spoken, playing } = createBench();
    bench.body.begin(createHears()).say(pieceOf("1", { voice: MAN, speed: 2.1 }));
    await settle();
    expect(spoken).toEqual([{ sounds: "1", voice: 1, speed: 1.4 }]);
    expect(playing()?.speed).toBeCloseTo(1.5);
  });

  it("open the networks with the first sentence, and free their memory at the end", async () => {
    const { bench, open, close } = createBench();
    const speaker = bench.body.begin(createHears());
    expect(open).not.toHaveBeenCalled();
    speaker.say(pieceOf("1"));
    await settle();
    speaker.end();
    await settle();
    expect(open).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });

  it("open them anew after a failure", async () => {
    vi.spyOn(console, "warn").mockReturnValue();
    const { bench, open, close, breakNetworks } = createBench();
    const hears = createHears();
    const speaker = bench.body.begin(hears);
    breakNetworks(true);
    speaker.say(pieceOf("1"));
    await settle();
    expect(hears.failed).toHaveBeenCalledExactlyOnceWith("1");
    expect(close).toHaveBeenCalledOnce();
    breakNetworks(false);
    speaker.say(pieceOf("1"));
    await settle();
    expect(open).toHaveBeenCalledTimes(2);
    expect(bench.saying()).toBe("1");
  });

  it("fail when their files are not on the device", async () => {
    const { bench, open } = createBench();
    open.mockResolvedValue(undefined);
    const hears = createHears();
    bench.body.begin(hears).say(pieceOf("1"));
    await settle();
    expect(hears.failed).toHaveBeenCalledExactlyOnceWith("1");
  });
});
