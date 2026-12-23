// Bodies that are wrong in one place. For the test of the kit only: a promise that no broken body fails would prove
// nothing.
import type { WindowPort, WindowShape } from "../port.ts";
import type { BreakBody } from "./made-up-window.ts";

/** One body that is wrong on purpose. */
interface BrokenBody {
  /** What it does wrong, read after "a body that". */
  readonly fault: string;
  readonly breakIt: BreakBody;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

const TELLS = "tells the size, the hinge and the posture, whichever of them changes";
const KEEPS = "gives the same object until the shape changes";
const LEAVES = "never changes a shape it has given out";
const CALLS = "calls back after a change, when `current` already gives the new shape";
const STOPS = "stops calling a subscriber that has ended, and only that one";

/** Together they break every promise of the kit. */
export const BROKEN_BODIES: readonly BrokenBody[] = [
  {
    fault: "forgets the hinge",
    breakIt: ({ current }: WindowPort): Partial<WindowPort> => {
      const shapes = new WeakMap<WindowShape, WindowShape>();
      return {
        current: () => {
          const shape = current();
          const known = shapes.get(shape) ?? { ...shape, hinge: undefined };
          shapes.set(shape, known);
          return known;
        },
      };
    },
    breaks: [TELLS, LEAVES, CALLS, STOPS],
  },
  {
    fault: "builds a new object at every call",
    breakIt: ({ current }: WindowPort): Partial<WindowPort> => ({
      current: () => ({ ...current() }),
    }),
    breaks: [KEEPS, CALLS],
  },
  {
    fault: "writes the new shape into the old one",
    breakIt: ({ current }: WindowPort): Partial<WindowPort> => {
      const only = { ...current() };
      return { current: () => Object.assign(only, current()) };
    },
    breaks: [LEAVES],
  },
  {
    fault: "never calls back",
    breakIt: () => ({ subscribe: () => () => undefined }),
    breaks: [CALLS, STOPS],
  },
  {
    fault: "calls back while it still gives the old shape",
    breakIt: ({ current, subscribe }: WindowPort): Partial<WindowPort> => {
      let isCalling = false;
      let before = current();
      return {
        current: () => {
          if (!isCalling) before = current();
          return before;
        },
        subscribe: (onChange) =>
          subscribe(() => {
            isCalling = true;
            onChange();
            isCalling = false;
          }),
      };
    },
    breaks: [CALLS],
  },
  {
    fault: "goes on calling a subscriber that has ended",
    breakIt: ({ subscribe }: WindowPort): Partial<WindowPort> => ({
      subscribe: (onChange) => {
        subscribe(onChange);
        return () => undefined;
      },
    }),
    breaks: [STOPS],
  },
  {
    fault: "takes the same function, given twice, for one subscriber",
    breakIt: ({ subscribe }: WindowPort): Partial<WindowPort> => {
      const stops = new Map<() => void, () => void>();
      return {
        subscribe: (onChange) => {
          if (!stops.has(onChange)) stops.set(onChange, subscribe(onChange));
          return () => {
            stops.get(onChange)?.();
            stops.delete(onChange);
          };
        },
      };
    },
    breaks: [STOPS],
  },
];
