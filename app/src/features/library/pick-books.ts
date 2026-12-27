// How a reader chooses files, from the shelf as well as from the menu.
import type { ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { openScreen } from "../../shell/layers/index.ts";
import { addToFolder, isPlaceOpen, pickInside } from "./book-place.ts";

/**
 * Opens the file window and gives what was chosen to the shelf, which says what became of each file. Call it directly in the
 * handler of a tap, or the browser refuses. On a phone with a folder for books the files go into it; a phone that has none yet
 * asks once where books are to be kept.
 *
 * @param notice - What the phone says while it copies into the folder.
 */
export async function pickBooks(context: ModuleContext, notice: string): Promise<void> {
  const files = context.bodyOf(filesPort);
  const { folder } = files;
  // A browser has no folder, and opens its window only straight from the tap.
  if (folder === undefined) return pickInside(files);
  if ((await folder.name()) !== undefined) return addToFolder(files, folder, notice);
  if (await isPlaceOpen(context)) openScreen("alert.book-place");
  else await pickInside(files);
}
