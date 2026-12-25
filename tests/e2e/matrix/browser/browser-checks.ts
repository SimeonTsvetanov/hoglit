// The checks that run inside the page, where the boxes, styles and points of a screen are. Vite builds this file to
// `/browser-checks.js`, and ../screen-checks.ts loads it into the page of a test.
import { findViolations } from "./axe.ts";
import { findPale } from "./contrast.ts";
import { findCovered } from "./covered.ts";
import { findCut } from "./cut.ts";
import { findHiddenFocus } from "./focus-ring.ts";
import { findKeyboardFaults } from "./keyboard.ts";
import { findMovement } from "./rest.ts";
import { findSmallTargets } from "./targets.ts";
import { findFixedText } from "./text-size.ts";
import { settle } from "./waiting.ts";

/** Says in words what is wrong with a screen and what to do about it. An empty list is good. */
export type BrowserCheck = (screen: Element) => readonly string[] | Promise<readonly string[]>;

const BROWSER_CHECKS = {
  cut: findCut,
  covered: findCovered,
  contrast: findPale,
  targets: findSmallTargets,
  axe: findViolations,
  rest: findMovement,
  focusRing: findHiddenFocus,
  textSize: findFixedText,
  keyboard: findKeyboardFaults,
} as const satisfies Readonly<Record<string, BrowserCheck>>;

/** Names one of them. */
export type BrowserCheckName = keyof typeof BROWSER_CHECKS;

/** Names a key that goes from one control of a group to another. */
export type ArrowKey = "ArrowRight" | "ArrowDown" | "ArrowLeft" | "ArrowUp";

declare global {
  // Two ways out of the page and one way in: `loadBrowserChecks` in ../screen-checks.ts puts them all there.
  interface Window {
    /** Takes a picture of the window as it stands. Resolves to a PNG as base64 text. */
    readonly takePngOfWindow: () => Promise<string>;
    /** Presses a key as a person does, so the browser moves the focus and shows it. */
    readonly pressKey: (key: "Tab" | "Escape" | ArrowKey) => Promise<void>;
    /** Runs one check on a screen, once every short movement has come to its end. */
    runBrowserCheck: (name: BrowserCheckName, screen: Element) => Promise<readonly string[]>;
  }
}

window.runBrowserCheck = async (name, screen) => {
  await settle();
  const faults = await BROWSER_CHECKS[name](screen);
  // A text that wraps is several lines, and all of them can have the same fault.
  return [...new Set(faults)];
};
