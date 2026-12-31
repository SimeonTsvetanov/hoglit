// The voices of the device with ours beside them: together they are one body, and keep its promises.
import { describe, expect, it, vi } from "vitest";
import { joinVoices } from "./joined.ts";
import type { MoreVoices, SpokenPiece, Voice, VoiceHears, VoicePort } from "./port.ts";
import { BENCH_VOICES, VOICE_KIT, type VoiceBench } from "./test/kit.ts";

const OWN: Voice = { id: "own:woman", name: "woman", language: "bg-BG" };

/** A body that says one piece after the other, when it is told to. */
function createBody(voices: readonly Voice[]) {
  let waiting: SpokenPiece[] = [];
  let hears: VoiceHears | undefined;
  let isBegun = false;
  const begin = (): void => {
    const [piece] = waiting;
    if (piece === undefined || isBegun) return;
    isBegun = true;
    hears?.began(piece.id);
  };
  const empty = (): readonly SpokenPiece[] => {
    const before = waiting;
    waiting = [];
    isBegun = false;
    return before;
  };
  const body: VoicePort = {
    voices: () => Promise.resolve(voices),
    begin: (given) => {
      empty();
      hears = given;
      return {
        say: (piece) => {
          waiting.push(piece);
          begin();
        },
        hush: empty,
        end: empty,
      };
    },
  };
  return {
    body,
    saying: () => waiting[0]?.text,
    finish: () => {
      const piece = waiting.shift();
      isBegun = false;
      if (piece !== undefined) hears?.ended(piece.id);
      begin();
    },
    fail: () => {
      const [piece] = empty();
      if (piece !== undefined) hears?.failed(piece.id);
    },
    interrupt: () => {
      empty();
      hears?.interrupted();
    },
  };
}

function createBench(areHere = false) {
  const device = createBody(BENCH_VOICES);
  const own = createBody([OWN]);
  const more: MoreVoices = {
    voices: [OWN],
    bytes: 1,
    areHere: () => Promise.resolve(areHere),
    bring: () => Promise.resolve({ ok: true, value: true }),
    remove: () => Promise.resolve(),
    sampleOf: () => "",
    guessPace: () => Promise.resolve(1),
  };
  return { device, own, joined: joinVoices(device.body, { more, body: own.body }) };
}

describe("two bodies as one", () => {
  it.each(VOICE_KIT)("$promise", ({ run }) => {
    const { device, joined } = createBench();
    return run({ ...device, body: joined } satisfies VoiceBench);
  });

  it("names our own voices, first, once they are on the device", async () => {
    expect(await createBench(true).joined.voices()).toEqual([OWN, ...BENCH_VOICES]);
  });

  it("gives each piece to the body that has its voice, one behind the other", () => {
    const { device, own, joined } = createBench(true);
    const [other] = BENCH_VOICES;
    if (other === undefined) throw new Error("The bench has voices.");
    const hears = { began: vi.fn(), ended: vi.fn(), failed: vi.fn(), interrupted: vi.fn() };
    const speaker = joined.begin(hears);
    speaker.say({ id: "1", text: "One", voice: OWN, speed: 1 });
    speaker.say({ id: "2", text: "Two", voice: other, speed: 1 });
    speaker.say({ id: "3", text: "Three", voice: OWN, speed: 1 });
    expect([own.saying(), device.saying()]).toEqual(["One", undefined]);
    own.finish();
    expect([own.saying(), device.saying()]).toEqual([undefined, "Two"]);
    device.finish();
    expect(own.saying()).toBe("Three");
    expect(hears.ended.mock.calls).toEqual([["1"], ["2"]]);
  });
});
