// The folder that the reader has chosen for books: what is new in it comes onto the shelf by itself.
import type { ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";

/**
 * Hands over what lies in the folder and has not been handed over before, to whoever shows the shelf. Without a folder, as in
 * every browser, it does nothing.
 *
 * @param context - The context of `shell.import`.
 * @returns When the files are handed over. It never rejects: a folder that cannot be read now is read at the next start.
 */
export async function addNewFromFolder({ bodyOf }: ModuleContext): Promise<void> {
  const files = bodyOf(filesPort);
  try {
    const found = await files.folder?.findNew();
    if (found === undefined || found.files.length + found.refused.length === 0) return;
    files.handOver({ ...found, isUnasked: true });
  } catch (cause: unknown) {
    console.warn("The folder for books was not read. The next start tries again:", cause);
  }
}
