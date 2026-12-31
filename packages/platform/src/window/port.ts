// The window as the app sees it: how large it is, what divides it and how the device is held.
import { definePort, type Port } from "@app/core/contracts";

/** The fold that divides the window of a foldable. It reaches from one edge to the other, so one side is enough. */
export interface Hinge {
  /** `"down"` parts left from right, `"across"` parts top from bottom. */
  readonly runs: "down" | "across";
  /** Where it begins: from the left edge when it runs down, from the top when it runs across. */
  readonly start: number;
  /** How wide it is. 0 when only a crease divides the screen. */
  readonly size: number;
}

/** The window at one moment, in CSS pixels. Never changed: a new one takes its place. */
export interface WindowShape {
  readonly width: number;
  /** Without the on-screen keyboard: typing never changes the pages. */
  readonly height: number;
  /** `undefined` when nothing divides the window. Of two hinges, the first from the top left. */
  readonly hinge: Hinge | undefined;
  /** `"halfOpen"`: a foldable stands on a table or is held like a book. */
  readonly posture: "flat" | "halfOpen";
}

/** The whole screen for the app, without the clock and the bars of the phone or of the browser. */
export interface FullScreen {
  /** What the reader has chosen. Bars that a gesture has brought go again by themselves, and change nothing here. */
  readonly isOn: () => boolean;
  /** Calls back when that has changed, also when the reader has left it at a computer. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Turns it on or off. When the device refuses, everything stays as it was. */
  readonly turn: (isOn: boolean) => Promise<void>;
  /** Whether the next start has it too. A tab of a browser may not take the whole screen by itself. */
  readonly isKept: boolean;
}

/**
 * Tells the shape of the window. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @example
 * const { subscribe, current } = context.bodyOf(windowPort);
 * const shape = useSyncExternalStore(subscribe, current); // draws again after every change
 */
export interface WindowPort {
  /** The same object until the shape changes, as React's `useSyncExternalStore` asks. */
  readonly current: () => WindowShape;
  /** Calls back after a change, when `current` already gives the new shape. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Resolves with the choice of the whole screen, or with nothing where the reader has none. */
  readonly openFullScreen: () => Promise<FullScreen | undefined>;
}

/** Stands for the window: a composition root binds a body to it. */
export const windowPort: Port<WindowPort> = definePort("platform.window");
