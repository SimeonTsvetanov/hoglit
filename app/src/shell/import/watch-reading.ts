// How much of a file has been read, told while somebody else reads it. Whoever keeps a file, copied or only measured, reads it once
// from its beginning to its end, 4 MB at a time: so this is how much of it is kept.
import type { GivenFile } from "@app/platform/files";

/**
 * Returns the same file, which tells of every piece that was read.
 *
 * @param onRead - Hears how many bytes from the beginning are done.
 */
export function watchReading(file: GivenFile, onRead: (bytes: number) => void): GivenFile {
  return {
    ...file,
    read: async (from, to) => {
      const piece = await file.read(from, to);
      if (piece.ok) onRead(from + piece.value.length);
      return piece;
    },
  };
}
