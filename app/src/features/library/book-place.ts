// Where the books that a reader adds are kept: in a folder of the phone, or inside the app. Asked once, where there is a choice.
import type { ModuleContext } from "@app/core/contracts";
import { type BookFolder, filesPort, type FilesPort } from "@app/platform/files";
import { storagePort } from "@app/platform/storage";
import { claimHint, HINT } from "../../shell/layers/index.ts";

/** The hint that is shown once the reader has answered. */
const ANSWERED = "feature.library.book-place";

/** Whether the reader still has to say where books are kept: the device has folders, none is chosen, and no answer was given. */
export async function isPlaceOpen(context: ModuleContext): Promise<boolean> {
  const { folder } = context.bodyOf(filesPort);
  if (folder === undefined || (await folder.name()) !== undefined) return false;
  const answered = await context.bodyOf(storagePort).read(HINT, ANSWERED);
  return answered.ok && answered.value?.isShown !== true;
}

/** Writes down that the reader has answered, so that the question does not come again. Settings change the answer. */
export async function settlePlace(context: ModuleContext): Promise<void> {
  await claimHint(context, ANSWERED);
}

/** Opens the file window of the browser and gives what was chosen to the shelf: these books are kept inside the app. */
export async function pickInside(files: FilesPort): Promise<void> {
  const picked = await files.pick({ several: true });
  if (picked.length > 0) files.handOver({ files: picked, refused: [] });
}

/**
 * Lets the reader pick files that are copied into the folder, and gives them to the shelf, which reads them from there.
 *
 * @param notice - What the phone says while it copies.
 */
export async function addToFolder(
  files: FilesPort,
  folder: BookFolder,
  notice: string,
): Promise<void> {
  const added = await folder.add(notice);
  if (added.files.length + added.refused.length > 0) files.handOver(added);
}

/**
 * Lets the reader choose the folder. The books that lie in it come onto the shelf; into an empty one the reader picks the
 * first ones at once. A window that was closed is no answer: the question comes again.
 */
export async function chooseFolder(context: ModuleContext, notice: string): Promise<void> {
  const files = context.bodyOf(filesPort);
  const { folder } = files;
  try {
    if (folder === undefined || !(await folder.choose())) return;
    await settlePlace(context);
    const there = await folder.findNew();
    if (there.files.length + there.refused.length > 0) files.handOver(there);
    else await addToFolder(files, folder, notice);
  } catch (cause: unknown) {
    console.warn("The folder for books did not answer:", cause);
  }
}
