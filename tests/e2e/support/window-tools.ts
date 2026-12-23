// The two ways to give a page its window and to take its picture: through the DevTools protocol, which only Chromium
// has, and through Playwright alone, which every browser understands. ./windows.ts chooses.
import type { WindowShape } from "@app/platform/window";
import type { CDPSession, Disposable, Page } from "@playwright/test";
import { changeFoldable, type FoldableAnswers, playFoldable } from "./played-foldable.ts";

/** What a test needs to do with the window of a page. */
export interface WindowTools {
  /** Resolves when the browser has the window; the page may hear of it a moment later. */
  readonly setWindow: (page: Page, shape: WindowShape) => Promise<void>;
  /** Takes a PNG of the window as it stands, one pixel for each CSS pixel, and changes nothing in the page. */
  readonly takePicture: (page: Page) => Promise<Buffer>;
}

/** One session per page: a window given through one session is not taken back through another. */
const sessions = new WeakMap<Page, Promise<CDPSession>>();

function sessionOf(page: Page): Promise<CDPSession> {
  const kept = sessions.get(page) ?? page.context().newCDPSession(page);
  sessions.set(page, kept);
  return kept;
}

/** Chromium itself plays the foldable: the hinge and the posture are its own answers, in scripts and in styles. */
export const devTools: WindowTools = {
  async setWindow(page, { width, height, hinge, posture }) {
    const session = await sessionOf(page);
    await session.send("Emulation.setDevicePostureOverride", {
      posture: { type: posture === "halfOpen" ? "folded" : "continuous" },
    });
    await session.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: true,
      ...(hinge && {
        displayFeature: {
          orientation: hinge.runs === "down" ? "vertical" : "horizontal",
          offset: hinge.start,
          maskLength: hinge.size,
        },
      }),
    });
  },
  // Not `page.screenshot()`, which would first give the page the window that Playwright knows of, without a hinge.
  async takePicture(page) {
    const session = await sessionOf(page);
    const { data } = await session.send("Page.captureScreenshot", { format: "png" });
    return Buffer.from(data, "base64");
  },
};

/** The script that waits for the next document of a page. The order of two is not defined, so there is never a second. */
const waitingScripts = new WeakMap<Page, Disposable>();

/** The size is the browser's own, the hinge and the posture are played by ./played-foldable.ts. */
export const playwrightAlone: WindowTools = {
  async setWindow(page, shape) {
    const answers = answersFor(shape);
    await waitingScripts.get(page)?.dispose();
    waitingScripts.set(page, await page.addInitScript(playFoldable, answers));
    // The empty page of a new tab has no scripts that could ask.
    if (page.url() !== "about:blank") await page.evaluate(changeFoldable, answers);
    await page.setViewportSize({ width: shape.width, height: shape.height });
  },
  takePicture(page) {
    // Without these Playwright would hide the line that blinks in a field, by changing the style of the field.
    // eslint-disable-next-line no-restricted-properties -- because Playwright gave the page this window itself
    return page.screenshot({ caret: "initial", animations: "allow", scale: "css" });
  },
};

function answersFor(shape: WindowShape): FoldableAnswers {
  return {
    segments: segmentsOf(shape),
    posture: shape.posture === "halfOpen" ? "folded" : "continuous",
  };
}

/** Returns the two parts of a window that a hinge divides, or the whole window. */
function segmentsOf({ width, height, hinge }: WindowShape): FoldableAnswers["segments"] {
  if (hinge === undefined) return [{ x: 0, y: 0, width, height }];
  const { start } = hinge;
  const end = start + hinge.size;
  return hinge.runs === "down"
    ? [
        { x: 0, y: 0, width: start, height },
        { x: end, y: 0, width: width - end, height },
      ]
    : [
        { x: 0, y: 0, width, height: start },
        { x: 0, y: end, width, height: height - end },
      ];
}
