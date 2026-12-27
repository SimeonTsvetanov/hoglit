// How a reader chooses files, from the shelf as well as from the menu.
import type { FilesPort } from "@app/platform/files";

/**
 * Opens the file window and gives what was chosen to the shelf, which says what became of each file. Call it directly in the
 * handler of a tap, or the browser refuses.
 */
export async function pickBooks(files: FilesPort): Promise<void> {
  const picked = await files.pick({ several: true, stay: true });
  if (picked.length > 0) files.handOver({ files: picked, refused: [] });
}
