// The kit of the window port: what every body promises, wherever it learns the shape from. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { WindowPort, WindowShape } from "../port.ts";

/** One device whose window the test can reshape, and the body that watches it. */
export interface WindowBench {
  readonly body: WindowPort;
  /** Resolves when the device has the new shape; the body may hear of it a moment later. */
  readonly reshape: (shape: WindowShape) => Promise<void>;
}

const PHONE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };
/** Half open like a book. */
const BOOK: WindowShape = {
  width: 841,
  height: 673,
  hinge: { runs: "down", start: 410, size: 20 },
  posture: "halfOpen",
};
/** The same device half open on a table. */
const TABLE: WindowShape = {
  width: 673,
  height: 841,
  hinge: { runs: "across", start: 410, size: 20 },
  posture: "halfOpen",
};
/** Fully open: only the posture changed. */
const FLAT_BOOK: WindowShape = { ...BOOK, posture: "flat" };
/** Fully open, on a device that no longer reports its hinge: only the hinge changed. */
const PLAIN_BOOK: WindowShape = { ...FLAT_BOOK, hinge: undefined };

const POLLS = 200;
const POLL_MS = 10;

/** Waits until the body gives this shape, for at most two seconds. */
async function awaitShape({ current }: WindowPort, shape: WindowShape): Promise<void> {
  const wanted = JSON.stringify(shape);
  for (let poll = 0; poll < POLLS; poll += 1) {
    if (JSON.stringify(current()) === wanted) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  throw new Error(`The body still gives ${JSON.stringify(current())} and not ${wanted}.`);
}

/** Reshapes the device and waits until the body gives the new shape. */
async function move({ body, reshape }: WindowBench, shape: WindowShape): Promise<void> {
  await reshape(shape);
  await awaitShape(body, shape);
}

/**
 * Everything a window body promises.
 *
 * @example
 * it.each(WINDOW_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const WINDOW_KIT: readonly KitCheck<WindowBench>[] = [
  {
    promise: "tells the size, the hinge and the posture, whichever of them changes",
    run: async (bench: WindowBench): Promise<void> => {
      for (const shape of [PHONE, BOOK, FLAT_BOOK, PLAIN_BOOK, TABLE, PHONE]) {
        await move(bench, shape);
      }
    },
  },
  {
    promise: "gives the same object until the shape changes",
    run: async (bench: WindowBench): Promise<void> => {
      await move(bench, PHONE);
      const before = bench.body.current();
      await bench.reshape({ ...PHONE });
      if (bench.body.current() !== before) {
        throw new Error("Nothing changed, and `current` gave another object.");
      }
    },
  },
  {
    promise: "never changes a shape it has given out",
    run: async (bench: WindowBench): Promise<void> => {
      await move(bench, PHONE);
      const before = bench.body.current();
      await move(bench, BOOK);
      if (before.width !== PHONE.width || before.hinge !== undefined) {
        throw new Error(`The shape given out before became ${JSON.stringify(before)}.`);
      }
    },
  },
  {
    promise: "calls back after a change, when `current` already gives the new shape",
    run: async (bench: WindowBench): Promise<void> => {
      await move(bench, PHONE);
      const seen: WindowShape[] = [];
      const stop = bench.body.subscribe(() => seen.push(bench.body.current()));
      await move(bench, BOOK);
      stop();
      // How many calls one change takes is left open: a device may tell the size first and the hinge after it.
      if (seen.length === 0) throw new Error("Nobody was called.");
      if (seen.at(-1) !== bench.body.current()) {
        throw new Error("The last call came before the new shape.");
      }
    },
  },
  {
    promise: "stops calling a subscriber that has ended, and only that one",
    run: async (bench: WindowBench): Promise<void> => {
      await move(bench, PHONE);
      const called: string[] = [];
      const countOne = (): void => {
        called.push("one");
      };
      // The same function twice, as two parts of a screen may do: they are two subscribers.
      const stopFirst = bench.body.subscribe(countOne);
      const stopSecond = bench.body.subscribe(countOne);
      stopFirst();
      await move(bench, BOOK);
      if (called.length === 0) throw new Error("The one that had not ended was not called.");
      stopSecond();
      called.length = 0;
      const stopOther = bench.body.subscribe(() => called.push("other"));
      await move(bench, PHONE);
      stopOther();
      if (called.includes("one")) throw new Error("One that had ended was called.");
      if (!called.includes("other")) throw new Error("A new one was not called.");
    },
  },
];
