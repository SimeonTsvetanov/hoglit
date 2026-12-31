// The Android body keeps the promises of the kit, on a bridge that is made up. Whether the phone speaks is heard on one.
import { describe, expect, it, vi } from "vitest";
import { createAndroidVoice, type VoiceBridge } from "./android.ts";
import { BENCH_VOICES, VOICE_KIT, type VoiceBench } from "./test/kit.ts";

type Answer = Parameters<VoiceBridge["nativeCallback"]>[3];
interface SaidPiece {
  readonly id: string;
  readonly text: string;
}

/** The other side of the bridge, as VoicePlugin.kt keeps it. */
function createMadeUpPhone() {
  let answer: Answer = () => undefined;
  let queue: SaidPiece[] = [];
  const begin = (): void => {
    const [first] = queue;
    if (first) answer({ what: "began", id: first.id });
  };
  const bridge: VoiceBridge = {
    nativeCallback: (_plugin, _method, _options, toAnswer) => {
      answer = toAnswer;
    },
    nativePromise: (_plugin, method, options) => {
      if (method === "voices") return Promise.resolve({ voices: BENCH_VOICES });
      if (method === "say") {
        queue.push(options as SaidPiece);
        if (queue.length === 1) begin();
      } else queue = [];
      return Promise.resolve();
    },
  };
  const tell: Answer = (told) => {
    answer(told);
  };
  return { bridge, tell, begin, queue: () => queue };
}

function createBench(): VoiceBench {
  const { bridge, tell, begin, queue } = createMadeUpPhone();
  return {
    body: createAndroidVoice(bridge),
    saying: () => queue()[0]?.text,
    finish: () => {
      const done = queue().shift();
      if (done) tell({ what: "ended", id: done.id });
      begin();
    },
    fail: () => {
      for (const { id } of [...queue()]) tell({ what: "failed", id });
    },
    interrupt: () => {
      queue().length = 0;
      tell({ what: "interrupted" });
    },
  };
}

describe("the Android body", () => {
  it.each(VOICE_KIT)("$promise", ({ run }) => run(createBench()));

  it("asks the phone to open its voices", async () => {
    const { bridge } = createMadeUpPhone();
    const nativePromise = vi.spyOn(bridge, "nativePromise");
    await createAndroidVoice(bridge).openSettings?.();
    expect(nativePromise).toHaveBeenCalledExactlyOnceWith("Voice", "openSettings", {});
  });

  it("has no voices and says nothing when the phone refuses", async () => {
    vi.spyOn(console, "warn").mockReturnValue();
    const body = createAndroidVoice({
      nativeCallback: (_plugin, _method, _options, answer) => {
        answer(null);
      },
      nativePromise: () => Promise.reject(new Error("no such plugin")),
    });
    expect(await body.voices()).toEqual([]);
    await body.openSettings?.();
    const failed = vi.fn();
    const hears = { began: vi.fn(), ended: vi.fn(), failed, interrupted: vi.fn() };
    const [voice] = BENCH_VOICES;
    if (voice) body.begin(hears).say({ id: "1", text: "One", voice, speed: 1 });
    await vi.waitFor(() => {
      expect(failed).toHaveBeenCalledExactlyOnceWith("1");
    });
  });
});
