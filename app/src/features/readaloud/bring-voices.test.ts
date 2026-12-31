// The one way of our own voices onto the device, which goes on while nobody looks.
import type { MoreVoices, VoicesOnTheirWay } from "@app/platform/voice";
import { expect, it, vi } from "vitest";
import { bringVoices, removeVoices, stopVoices } from "./bring-voices.ts";

/** Voices whose way ends when the test says so, or when they are stopped. */
function createMore() {
  let way: VoicesOnTheirWay | undefined;
  let end: ((isWhole: boolean) => void) | undefined;
  const bring = vi.fn(
    (given: VoicesOnTheirWay) =>
      new Promise<{ readonly ok: true; readonly value: boolean }>((resolve) => {
        way = given;
        end = (value) => {
          resolve({ ok: true, value });
        };
        given.signal.addEventListener("abort", () => end?.(false));
      }),
  );
  const more = { bring, remove: vi.fn(() => Promise.resolve()) } as unknown as MoreVoices;
  return { more, bring, come: () => way?.onProgress(0.5), arrive: () => end?.(true) };
}

it("fetches them once, however often it is asked", async () => {
  const { more, bring, come, arrive } = createMore();
  const first = bringVoices(more);
  expect(await bringVoices(more)).toBe(false);
  come();
  arrive();
  expect(await first).toBe(true);
  expect(bring).toHaveBeenCalledOnce();
});

it("can be stopped and begun again", async () => {
  const { more, arrive } = createMore();
  const stopped = bringVoices(more);
  stopVoices();
  expect(await stopped).toBe(false);
  const again = bringVoices(more);
  arrive();
  expect(await again).toBe(true);
});

it("removes them", async () => {
  const { more } = createMore();
  await removeVoices(more);
  expect(more.remove).toHaveBeenCalledOnce();
});
