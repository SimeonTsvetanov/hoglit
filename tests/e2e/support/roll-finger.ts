// Runs in Node: the finger of a reader on a book that is one long roll.
import type { CDPSession, Page } from "@playwright/test";

/** So far a finger goes between two frames of the screen, in CSS pixels. */
const STRIDE = 25;
/** In so many of them it is over when it lets the text run on. */
const FLICK_STEPS = 12;

/** The finger of a reader on a roll. */
interface RollFinger {
  /** Pushes the text by so many pixels, up to read on, and lets go when it rests. */
  readonly push: (distance: number) => Promise<void>;
  /** Lets go while it moves, so that the text runs on by its own weight. */
  readonly flick: (way: "forward" | "back") => Promise<void>;
}

/**
 * Makes one that touches as the browser hears it from the glass. The gesture that DevTools makes by itself moves no page from inside a
 * frame, and says nothing.
 */
export async function createRollFinger(page: Page): Promise<RollFinger> {
  const session: CDPSession = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number): Promise<unknown> =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y === undefined ? [] : [{ x: width / 2, y }],
    });
  /** The browser keeps the first pixels to itself, until it knows that this is no tap. */
  const move = async (from: number, to: number): Promise<void> => {
    await touch("touchStart", from);
    const steps = Math.max(1, Math.round(Math.abs(to - from) / STRIDE));
    for (let step = 1; step <= steps; step += 1) {
      await touch("touchMove", from + ((to - from) * step) / steps);
      await page.waitForTimeout(8);
    }
  };
  const most = height * 0.7;
  return {
    push: async (distance) => {
      const times = Math.ceil(Math.abs(distance) / most); // all the same: a very short one would be a tap
      const by = distance / times;
      const middle = height / 2;
      for (let time = 0; time < times; time += 1) {
        await move(middle + by / 2, middle - by / 2);
        await page.waitForTimeout(80); // or the text would run on
        await touch("touchMove", middle - by / 2);
        await touch("touchEnd");
      }
    },
    flick: async (way) => {
      const [from, to] = way === "forward" ? [0.8, 0.2] : [0.2, 0.8];
      // Nobody waits for an answer here: a page that has much to do would make the finger slow, and the text would not run on.
      const sent = [touch("touchStart", height * from)];
      for (let step = 1; step <= FLICK_STEPS; step += 1) {
        await page.waitForTimeout(8);
        sent.push(touch("touchMove", height * (from + ((to - from) * step) / FLICK_STEPS)));
      }
      sent.push(touch("touchEnd"));
      await Promise.all(sent);
    },
  };
}
