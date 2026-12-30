// A window made up for a test: it has the shape the test gives it. It stands for a real body where there is no browser.
import { createSubscribers } from "@app/core/contracts";
import type { WindowPort, WindowShape } from "../port.ts";
import type { WindowBench } from "./kit.ts";

const FIRST_SHAPE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };

/** Returns the calls that are wrong, over the ones that are right. For `broken-bodies.ts` only. */
export type BreakBody = (right: WindowPort) => Partial<WindowPort>;

/** Creates a window that keeps every promise of the kit, but for what `breakIt` replaces. */
export function createMadeUpWindow(breakIt: BreakBody = () => ({})): WindowBench {
  const subscribers = createSubscribers((cause) => {
    throw cause;
  });
  let shape = FIRST_SHAPE;
  const right: WindowPort = {
    current: () => shape,
    subscribe: subscribers.add,
    openFullScreen: () => Promise.resolve(undefined),
  };
  return {
    body: { ...right, ...breakIt(right) },
    reshape: (next) => {
      if (JSON.stringify(next) !== JSON.stringify(shape)) {
        shape = next;
        subscribers.callAll();
      }
      return Promise.resolve();
    },
  };
}
