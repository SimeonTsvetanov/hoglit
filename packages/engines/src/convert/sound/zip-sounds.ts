// Puts new sound files into one ZIP. The files are not packed: sound is packed already, and so nothing of it has to be in the memory.
import type { BookFile } from "@app/core/contracts";
import { checksumOf, layOutZip, type ZipEntry } from "@app/engines/books";
import { fileOfPieces, type Piece, readPart, sizeOfAll } from "./pieces.ts";

/** One file on its way into the ZIP. */
interface NewFile {
  readonly name: string;
  readonly pieces: readonly Piece[];
}

const WINDOW = 1_048_576;

/** Lays out the ZIP. Every file is read once, because its checksum stands before it. */
export async function zipSounds(
  source: BookFile,
  files: readonly NewFile[],
  onProgress: (part: number) => void,
): Promise<readonly Piece[]> {
  const all = files.reduce((sum, { pieces }) => sum + sizeOfAll(pieces), 0);
  const entries: ZipEntry[] = [];
  let done = 0;
  for (const { name, pieces } of files) {
    const file = fileOfPieces(source, pieces);
    let checksum = 0;
    for (let from = 0; from < file.size; from += WINDOW) {
      const bytes = await readPart(file, from, from + WINDOW);
      checksum = checksumOf(bytes, checksum);
      done += bytes.length;
      onProgress(done / all);
    }
    entries.push({ path: name, size: file.size, checksum });
  }
  const { headers, end } = layOutZip(entries);
  return [...files.flatMap(({ pieces }, at) => [headers[at] ?? end, ...pieces]), end];
}
