// Saving in a browser: the file goes the way of every download, which each browser allows for a tap and without asking us for more.
// Loaded with the first file that is saved, because the first screen has none.
import type { BookFile } from "@app/core/contracts";
import type { FilesPort } from "./port.ts";

/** How long the file stays in the memory after the press: a browser may only then begin to read it. */
const STAYS_MS = 60_000;

/** The `save` of the web body. Where the file went, only the browser knows, so it counts as saved. */
export const saveByDownload: FilesPort["save"] = async ({ name, content: given }) => {
  const content = given instanceof Blob ? given : await gather(given);
  if (content === undefined) return NOT_READ;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, STAYS_MS);
  return { ok: true, value: true };
};

const NOT_READ = {
  ok: false,
  error: { code: "FILE_NOT_SAVED", cause: "A part of the file cannot be read." },
} as const;

/** What is read at once. A browser may lay finished pieces on the disk, so a long recording never lies in the memory as a whole. */
const PIECE_BYTES = 4 * 1024 * 1024;

/** Reads all of it, because a browser downloads only a `Blob`. */
async function gather(file: BookFile & { readonly type: string }): Promise<Blob | undefined> {
  const pieces: Blob[] = [];
  for (let from = 0; from < file.size; from += PIECE_BYTES) {
    const piece = await file.read(from, Math.min(from + PIECE_BYTES, file.size));
    if (!piece.ok) return undefined;
    pieces.push(new Blob([piece.value]));
  }
  return new Blob(pieces, { type: file.type });
}
