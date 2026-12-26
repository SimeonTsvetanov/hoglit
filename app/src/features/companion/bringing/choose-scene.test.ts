import * as fc from "fast-check";
import { expect, it } from "vitest";
import { type Choice, chooseScene, endScene, sceneNow } from "./choose-scene.ts";

const chance = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

it("never plays the same scene or the same words twice in a row", async () => {
  await fc.assert(
    fc.property(fc.array(chance), (chances) => {
      let last: Choice | undefined;
      for (const one of chances) {
        const next = chooseScene(last, () => one);
        expect(next.kind).not.toBe(last?.kind);
        expect(next.voice).not.toBe(last?.voice);
        last = next;
      }
    }),
  );
});

it("can begin with each of the six", () => {
  const all = [0, 1, 2, 3, 4, 5].map((at) => chooseScene(undefined, () => at / 6));
  expect(new Set(all.map(({ kind, voice }) => `${kind} ${voice}`)).size).toBe(6);
});

it("keeps to one scene until the books are there", () => {
  const first = sceneNow();
  expect(sceneNow()).toBe(first);
  endScene();
  expect(sceneNow().kind).not.toBe(first.kind);
});
