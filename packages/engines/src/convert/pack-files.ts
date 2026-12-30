// Collects the files of the new book and makes one ZIP of them: that is what an EPUB, a Word file and a comic are.
import type { Bytes } from "@app/core/contracts";
import { checksumOf, layOutZip, type ZipEntry } from "@app/engines/books";

/** A ZIP on its way. The files stand in it in the order in which they were added. */
export interface FileCollector {
  /** Adds a text and packs it. */
  readonly addText: (path: string, text: string) => Promise<void>;
  /** Adds a file as it is: a picture is packed already, and the first file of an EPUB may not be. */
  readonly add: (path: string, bytes: Bytes) => void;
  /** Makes the ZIP. */
  readonly finish: (mediaType: string) => Blob;
}

/** Creates an empty ZIP. */
export function collectFiles(): FileCollector {
  const entries: ZipEntry[] = [];
  // As blobs, which a browser may lay on the disk: a comic can have a gigabyte.
  const contents: Blob[] = [];
  return {
    addText: async (path, text) => {
      const bytes = new TextEncoder().encode(text);
      const packed = await deflate(bytes);
      const { length: size } = bytes;
      entries.push({ path, size, checksum: checksumOf(bytes), packedSize: packed.size });
      contents.push(packed);
    },
    add: (path, bytes) => {
      entries.push({ path, size: bytes.length, checksum: checksumOf(bytes) });
      contents.push(new Blob([bytes]));
    },
    finish: (type) => {
      const { headers, end } = layOutZip(entries);
      const parts = contents.flatMap((content, index) => [headers[index] ?? end, content]);
      return new Blob([...parts, end], { type });
    },
  };
}

function deflate(bytes: Bytes): Promise<Blob> {
  const packed = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Response(packed).blob();
}
