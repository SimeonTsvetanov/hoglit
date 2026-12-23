// The windows the app is tested in, and how a test gives one to a page. Playwright's own `setViewportSize` knows neither a
// hinge nor a posture, so both go through the DevTools protocol of Chromium.
import type { WindowShape } from "@app/platform/window";
import type { CDPSession, Page } from "@playwright/test";

/** One window the app is tested in. */
export interface TestWindow {
  /** Read as a part of the name of a test. */
  readonly name: string;
  readonly shape: WindowShape;
  /** How many pages the app has to show in it. */
  readonly pageCount: 1 | 2;
}

const flat = (width: number, height: number): WindowShape => ({
  width,
  height,
  hinge: undefined,
  posture: "flat",
});

/** An upright phone: one page. */
export const PHONE: WindowShape = flat(390, 844);

/** A Fold fully open: two pages, with the hinge between them. */
export const OPEN_FOLD: WindowShape = {
  width: 841,
  height: 673,
  hinge: { runs: "down", start: 410, size: 20 },
  posture: "flat",
};

/** The same Fold half open on a table: two pages, and the hinge runs across both. */
export const FOLD_ON_TABLE: WindowShape = {
  width: 673,
  height: 841,
  hinge: { runs: "across", start: 410, size: 20 },
  posture: "halfOpen",
};

/** The windows in which every screen is checked. A new one is a new line. */
export const TEST_WINDOWS: readonly TestWindow[] = [
  { name: "smallest phone", shape: flat(320, 568), pageCount: 1 },
  { name: "phone", shape: PHONE, pageCount: 1 },
  { name: "large phone", shape: flat(430, 932), pageCount: 1 },
  { name: "open Fold", shape: OPEN_FOLD, pageCount: 2 },
  { name: "Fold on a table", shape: FOLD_ON_TABLE, pageCount: 2 },
  { name: "tablet", shape: flat(820, 1180), pageCount: 2 },
  { name: "lying tablet", shape: flat(1280, 800), pageCount: 2 },
  { name: "monitor", shape: flat(1700, 1000), pageCount: 2 },
];

/** One session per page: a window given through one session is not taken back through another. */
const sessions = new WeakMap<Page, Promise<CDPSession>>();

function sessionOf(page: Page): Promise<CDPSession> {
  const kept = sessions.get(page) ?? page.context().newCDPSession(page);
  sessions.set(page, kept);
  return kept;
}

/**
 * Gives the page this window. Resolves when the browser has it; the page may hear of it a moment later.
 *
 * @example
 * await setWindow(page, OPEN_FOLD);
 * await expect(page.locator("main")).toHaveAttribute("data-pages", "2");
 */
export async function setWindow(
  page: Page,
  { width, height, hinge, posture }: WindowShape,
): Promise<void> {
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
}

/** Takes a picture of the window as it stands. `page.screenshot()` would first give the page another window. */
export async function takePicture(page: Page): Promise<Buffer> {
  const session = await sessionOf(page);
  const { data } = await session.send("Page.captureScreenshot", { format: "png" });
  return Buffer.from(data, "base64");
}
