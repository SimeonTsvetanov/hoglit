import { describe, expect, it } from "vitest";
import { listenForPushes, type Push } from "./pushes.ts";

/** Returns when a new push began, in milliseconds. */
function findNew(pushes: readonly Push[]): readonly number[] {
  const isNew = listenForPushes();
  return pushes.filter(isNew).map(({ at }) => at);
}

/** A stroke over a touchpad: it grows while the fingers move, and fades for a second after they have left. */
function stroke(begin: number, way: number): readonly Push[] {
  const fading = Array.from({ length: 60 }, (_, index) => 60 * 0.93 ** index);
  return [5, 20, 45, 60, ...fading].map((by, index) => ({ at: begin + index * 16, by: by * way }));
}

describe("listenForPushes", () => {
  it("hears every notch of a wheel, slow or fast", () => {
    const notches = [0, 60, 120, 700].map((at) => ({ at, by: 100 }));
    expect(findNew(notches)).toEqual([0, 60, 120, 700]);
  });

  it("hears nothing more once a stroke fades", () => {
    expect(findNew(stroke(0, 1)).filter((at) => at > 100)).toEqual([]);
  });

  it("hears a second stroke before the first has faded, and one the other way", () => {
    const first = stroke(0, 1).slice(0, 40);
    for (const way of [1, -1]) {
      const heard = findNew([...first, ...stroke(656, way)]);
      expect(heard.some((at) => at >= 656 && at < 750)).toBe(true);
    }
  });

  it("does not take the trembling at the end for a push", () => {
    const tail = [3, 2, 2, 1, 1, 2, 1].map((by, index) => ({ at: 40 + index * 16, by }));
    expect(findNew([{ at: 0, by: 30 }, ...tail])).toEqual([0]);
  });
});
