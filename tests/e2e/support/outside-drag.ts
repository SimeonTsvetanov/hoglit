// Drops something from outside the browser, such as a file on the desktop, onto a page. The browser itself sends the
// events, so what it does by itself with a drop happens too. Through the DevTools protocol, which only Chromium has.
import type { Locator, Page } from "@playwright/test";

/** What is dropped: files and folders of this computer by their full path, or a link. */
export type OutsideThings = { readonly paths: readonly string[] } | { readonly link: string };

/** The reader's system allows everything: to copy, to link and to move. A browser opens nothing that may only be moved. */
const COPY_LINK_MOVE = 1 | 2 | 16;

/** Drops something from outside on the middle of an element. */
export async function dropFromOutside(
  page: Page,
  things: OutsideThings,
  on: Locator,
): Promise<void> {
  const box = await on.boundingBox();
  if (box === null) throw new Error("Nothing can be dropped on an element that is not drawn.");
  const place = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const link = "link" in things ? things.link : undefined;
  const data = {
    items:
      link === undefined
        ? []
        : ["text/uri-list", "text/plain"].map((mimeType) => ({ mimeType, data: link })),
    files: "paths" in things ? [...things.paths] : [],
    dragOperationsMask: COPY_LINK_MOVE,
  };
  const session = await page.context().newCDPSession(page);
  for (const type of ["dragEnter", "dragOver", "drop"] as const) {
    await session.send("Input.dispatchDragEvent", { type, ...place, data });
  }
}
