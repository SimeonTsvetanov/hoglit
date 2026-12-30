// The body for the Android app. Its window is a page, and what another app shares or opens comes from Kotlin.
import { createBookFolder, type FolderBridge } from "./android-folder.ts";
import { createAndroidPick, type PickBridge } from "./android-pick.ts";
import {
  createAndroidSave,
  createAndroidShare,
  createAndroidSharePicture,
  createAndroidTranslate,
  type SaveBridge,
} from "./android-save.ts";
import { type FilesBridge, takeHandedOver } from "./android-handed-over.ts";
import { createPageFiles } from "./page-files.ts";
import type { FilesPort } from "./port.ts";

export type { FolderBridge } from "./android-folder.ts";
export type { PickBridge } from "./android-pick.ts";
export type { SaveBridge } from "./android-save.ts";
export type { FilesBridge } from "./android-handed-over.ts";
export { openPlace } from "./file-at-place.ts";

/**
 * Does what `createWebFiles` does, and is made at the same moment. It has a folder for books too.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 */
export function createAndroidFiles(
  bridge: FilesBridge & FolderBridge & PickBridge & SaveBridge,
): FilesPort {
  // Every file. The list of the browser would grey out the recordings: a web view hands it to the phone as it stands, and does not
  // drop it as Chrome does (docs/STACK.md, "Gotchas", 11).
  const { port, deliver } = createPageFiles("");
  takeHandedOver(bridge, deliver);
  return {
    ...port,
    pick: createAndroidPick(bridge, port.pick),
    save: createAndroidSave(bridge),
    shareText: createAndroidShare(bridge),
    sharePicture: createAndroidSharePicture(bridge),
    translateText: createAndroidTranslate(bridge),
    folder: createBookFolder(bridge),
  };
}
