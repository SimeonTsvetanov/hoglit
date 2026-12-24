// The body for the Android app. Its window is a page, and what another app shares or opens comes from Kotlin.
import { type FilesBridge, takeHandedOver } from "./android-handed-over.ts";
import { createPageFiles } from "./page-files.ts";
import type { FilesPort } from "./port.ts";

export type { FilesBridge } from "./android-handed-over.ts";

/**
 * Does what `createWebFiles` does, and is made at the same moment.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 */
export function createAndroidFiles(bridge: FilesBridge): FilesPort {
  const { port, deliver } = createPageFiles();
  takeHandedOver(bridge, deliver);
  return port;
}
