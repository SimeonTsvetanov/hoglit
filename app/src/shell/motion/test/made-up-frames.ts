// The frames of a browser, for tests in Node: time stands still until a test draws the next frame.

/** What a test does with the frames, and what it can see of them. */
export interface MadeUpFrames {
  /** The browser's functions, to be put in their place with `vi.stubGlobal`. */
  readonly globals: Readonly<
    Record<"requestAnimationFrame" | "cancelAnimationFrame" | "performance", unknown>
  >;
  /** How many frames are asked for and not drawn yet. */
  readonly waiting: () => number;
  /** Lets the time pass and draws what was asked for before it, as a browser does. */
  readonly drawNext: (afterMs: number) => void;
}

/** Creates the frames of one window. Its clock starts at 1000. */
export function createMadeUpFrames(): MadeUpFrames {
  const asked = new Map<number, FrameRequestCallback>();
  let now = 1000;
  let lastId = 0;
  return {
    globals: {
      performance: { now: () => now },
      requestAnimationFrame: (draw: FrameRequestCallback): number => {
        lastId += 1;
        asked.set(lastId, draw);
        return lastId;
      },
      cancelAnimationFrame: (id: number): void => {
        asked.delete(id);
      },
    },
    waiting: () => asked.size,
    drawNext: (afterMs) => {
      now += afterMs;
      const due = [...asked.values()];
      asked.clear();
      for (const draw of due) draw(now);
    },
  };
}
