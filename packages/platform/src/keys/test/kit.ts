// The kit of the port for keys: what every body promises, whatever keys its device has. For tests only.
import type { KitCheck, TurnWay } from "@app/core/contracts";
import type { KeysPort } from "../port.ts";

/** One device whose keys the test can press, and the body that listens to them. */
export interface KeysBench {
  readonly body: KeysPort;
  /** Presses the key for a way and lets it go. Resolves when the body has heard of it. */
  readonly press: (way: TurnWay) => Promise<void>;
  /** Holds it for so long that the device repeats it. */
  readonly hold: (way: TurnWay) => Promise<void>;
}

/** Compares what was heard with what should have been. */
function assertHeard(heard: readonly TurnWay[], wanted: readonly TurnWay[]): void {
  if (heard.join() === wanted.join()) return;
  throw new Error(`Heard "${heard.join()}" and not "${wanted.join()}".`);
}

/**
 * Everything a body for keys promises.
 *
 * @example
 * it.each(KEYS_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const KEYS_KIT: readonly KitCheck<KeysBench>[] = [
  {
    promise: "tells of each press once, with its way",
    run: async ({ body, press }: KeysBench): Promise<void> => {
      const heard: TurnWay[] = [];
      const stop = body.listen((way) => heard.push(way));
      for (const way of ["forward", "forward", "back"] as const) await press(way);
      stop();
      assertHeard(heard, ["forward", "forward", "back"]);
    },
  },
  {
    promise: "tells of a key that is held once",
    run: async ({ body, hold }: KeysBench): Promise<void> => {
      const heard: TurnWay[] = [];
      const stop = body.listen((way) => heard.push(way));
      await hold("forward");
      stop();
      assertHeard(heard, ["forward"]);
    },
  },
  {
    promise: "tells nothing to a listener that has ended, and goes on telling the others",
    run: async ({ body, press }: KeysBench): Promise<void> => {
      const ended: TurnWay[] = [];
      const other: TurnWay[] = [];
      const stopFirst = body.listen((way) => ended.push(way));
      const stopOther = body.listen((way) => other.push(way));
      stopFirst();
      await press("back");
      stopOther();
      await press("forward");
      assertHeard(ended, []);
      assertHeard(other, ["back"]);
    },
  },
];
