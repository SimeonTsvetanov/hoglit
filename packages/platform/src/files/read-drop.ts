// Sorts what was dropped into files and what the app refuses.
import type { PlainErrorCode } from "@app/core/contracts";
import { giveFile } from "./given-file.ts";
import type { Delivery, GivenFile, RefusedItem } from "./port.ts";

const refuse = (code: PlainErrorCode, name = ""): RefusedItem => ({ name, error: { code } });

/**
 * Tells whether this was dragged out of a page. A browser may add a picture as a file, but always beside its address. A
 * file from the disk has no address, or one that begins with "file:".
 */
function isFromPage(data: DataTransfer): boolean {
  const address = data.getData("text/uri-list");
  return address !== "" && !address.startsWith("file:");
}

/**
 * Reads a drop. Call it inside the `drop` event: afterwards the browser has emptied `data`.
 *
 * A folder is known by its entry, so nothing in it is listed or read.
 */
export function readDrop(data: DataTransfer): Delivery {
  const files: GivenFile[] = [];
  const refused: RefusedItem[] = [];
  const items = isFromPage(data) ? [] : [...data.items].filter(({ kind }) => kind === "file");
  for (const item of items) {
    const entry = item.webkitGetAsEntry();
    if (entry?.isDirectory) {
      refused.push(refuse("FOLDER_NOT_TAKEN", entry.name));
      continue;
    }
    const file = item.getAsFile();
    if (file === null) refused.push(refuse("FILE_NOT_READ", entry?.name));
    else files.push(giveFile(file));
  }
  if (items.length === 0) refused.push(refuse("NO_FILE_DROPPED"));
  return { way: "drop", files, refused };
}
