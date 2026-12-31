// When the browser is asked to promise that it keeps what the reader has added. Without the promise it may delete everything
// when the device runs out of space. What the phone answered, and when: docs/adr/003-where-the-files-of-books-lie.md.
import type { ModuleContext } from "@app/core/contracts";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { changeRecord } from "./change-record.ts";
import { PERSISTENCE_REQUEST, type PersistenceRequest } from "./records.ts";

/**
 * Asks for the promise when it is time to: once, and once more in the installed app when the answer in the tab was no. Not
 * more often, because Firefox shows the reader a question each time.
 *
 * @remarks
 * The record is written before the question. So two windows ask once together, and a reader who closes the app instead of
 * answering is not asked again. When the record cannot be written, nobody is asked: it would happen again each time.
 */
export async function askToPersist(context: ModuleContext): Promise<void> {
  const files = context.bodyOf(storedFilesPort);
  if (await files.isPersistent()) return;
  const askedIn: PersistenceRequest["askedIn"] = isInstalled() ? "installedApp" : "tab";
  const before = await changeRecord(
    context.bodyOf(storagePort),
    PERSISTENCE_REQUEST,
    "app",
    // The installed app counts for both, so a later question in a tab does not take its place.
    (last) => ({ askedIn: last?.askedIn === "installedApp" ? "installedApp" : askedIn }),
  );
  if (before.ok && !wasAsked(before.value, askedIn)) await files.askToPersist();
}

/** Tells whether nobody has to ask any more: it was asked here, or in the installed app, which counts for both. */
function wasAsked(
  last: PersistenceRequest | undefined,
  here: PersistenceRequest["askedIn"],
): boolean {
  return last?.askedIn === here || last?.askedIn === "installedApp";
}

/**
 * Tells whether the app runs from its icon and not in a tab: on Android on the whole screen, elsewhere in a window of its own. A tab
 * that has taken the whole screen itself stays a tab.
 */
export function isInstalled(): boolean {
  if (matchMedia("(display-mode: standalone)").matches) return true;
  return matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement;
}
