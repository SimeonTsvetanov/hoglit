// The way to the worker and back, with the real follower behind it and networks that are made up.
import { describe, expect, it, vi } from "vitest";
import { openNarrator } from "./open-narrator.ts";
import { writeSmallLists } from "./test/small-lists.ts";
import { createFollower } from "./worker/follow-orders.ts";
import type { NarratorAnswer, NarratorOrder, VoiceFiles } from "./worker/messages.ts";
import type { Networks } from "./worker/networks.ts";

const pack = (content: string): Promise<Blob> =>
  new Response(new Blob([content]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
const FILES: VoiceFiles = {
  runtime: await pack("r"),
  lists: await pack(writeSmallLists()),
  stress: await pack("s"),
  text: await pack("t"),
  sound: await pack("o"),
};

/** The second question is answered at once, the first one only later: they still have to come back in their order. */
const createNetworks = (): Networks => ({
  findStresses: ({ words, mostVowels }) =>
    Promise.resolve(new Float32Array(words.length * mostVowels)),
  speak: (sounds) =>
    new Promise((resolve) => {
      setTimeout(
        () => {
          resolve(new Float32Array(sounds.length * 1000).fill(0.5));
        },
        sounds.length > 3 ? 20 : 0,
      );
    }),
});

/** A worker in the same thread. */
function createWorker(open: () => Promise<Networks>) {
  const follow = createFollower(open);
  const worker = {
    onmessage: undefined as ((message: { data: NarratorAnswer }) => void) | undefined,
    onerror: undefined as
      ((event: { message: string; preventDefault: () => void }) => void) | undefined,
    terminate: vi.fn(),
    postMessage: (order: NarratorOrder) => {
      void follow(order).then((data) => {
        worker.onmessage?.({ data });
      });
    },
  };
  return worker;
}

const start = (open = () => Promise.resolve(createNetworks())) => {
  const worker = createWorker(open);
  return { worker, narrator: openNarrator(FILES, () => worker as unknown as Worker) };
};

describe("the narrator in its worker", () => {
  it("answers what it was asked before it was open, each question in its turn", async () => {
    const { narrator } = start();
    const [read, long, short] = await Promise.all([
      narrator.read("Едно, две."),
      narrator.speak({ sounds: "abcdef", pause: 0, voice: 0, speed: 1 }),
      narrator.speak({ sounds: "ab", pause: 0, voice: 0, speed: 1 }),
    ]);
    expect(read.ok && read.value.map(({ sounds }) => sounds)).toEqual([
      expect.stringMatching(/dv/),
    ]);
    expect(long.ok && short.ok && long.value.size > short.value.size).toBe(true);
    expect(long.ok && long.value.type).toBe("audio/wav");
  });

  it("fails every question when the networks do not open", async () => {
    const { narrator, worker } = start(() => Promise.reject(new Error("Out of memory")));
    expect(await narrator.read("Едно.")).toMatchObject({ ok: false });
    expect(await narrator.read("Две.")).toMatchObject({
      error: { code: "VOICE_FAILED", cause: "Error: Out of memory" },
    });
    expect(worker.terminate).toHaveBeenCalled();
  });

  it("fails who waits when the worker dies or is closed", async () => {
    const dying = start();
    const asked = dying.narrator.read("Едно.");
    dying.worker.onerror?.({ message: "It died", preventDefault: vi.fn() });
    expect(await asked).toMatchObject({ error: { cause: "It died" } });
    const { narrator } = start();
    const waiting = narrator.read("Едно.");
    narrator.close();
    expect(await waiting).toMatchObject({ ok: false });
  });
});
