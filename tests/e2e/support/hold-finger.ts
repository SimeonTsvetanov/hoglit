// A finger that stays on the glass, which Playwright cannot do: it only taps. Only Chromium can be told to.
import type { Page } from "@playwright/test";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** A finger that touches the page. */
export interface Finger {
  readonly down: (at: Point) => Promise<void>;
  /** Goes there in some steps, as a hand does. */
  readonly moveTo: (at: Point) => Promise<void>;
  readonly up: () => Promise<void>;
}

/** Longer than a finger holds a word before it is selected. */
const HELD_MS = 550;
const STEPS = 6;

/** Returns a finger over the page. */
export async function createFinger(page: Page): Promise<Finger> {
  const session = await page.context().newCDPSession(page);
  let now: Point = { x: 0, y: 0 };
  const touch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    at?: Point,
  ): Promise<void> => {
    await session.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
  };
  return {
    down: async (at) => {
      now = at;
      await touch("touchStart", at);
    },
    moveTo: async (to) => {
      const from = now;
      for (let step = 1; step <= STEPS; step += 1) {
        const part = step / STEPS;
        now = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
        await touch("touchMove", now);
      }
    },
    up: () => touch("touchEnd"),
  };
}

/** Holds a point until the word there is selected, and lets go. */
export async function holdAt(page: Page, finger: Finger, at: Point): Promise<void> {
  await finger.down(at);
  await page.waitForTimeout(HELD_MS); // because nothing but time tells a hold from a tap
  await finger.up();
}
