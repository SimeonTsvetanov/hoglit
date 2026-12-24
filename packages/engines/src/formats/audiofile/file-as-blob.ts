// A file of ours in the form that the package for tags reads: a `Blob`, of which it takes one small piece after another.
import type { BookFile, Bytes } from "@app/core/contracts";
import { UnreadableFile } from "./failures.ts";

/** Read at once, because the package asks for a few bytes at a time and each look at the disk takes long. */
const BLOCK = 64 * 1024;

/** Makes the function that reads parts of a file and keeps the last block. */
function createBlockReader(file: BookFile): (from: number, to: number) => Promise<Bytes> {
  let block: { readonly from: number; readonly bytes: Bytes } | undefined;
  const load = async (from: number, to: number): Promise<Bytes> => {
    const read = await file.read(from, Math.min(to, file.size));
    if (!read.ok) throw new UnreadableFile(read.error);
    return read.value;
  };
  return async (from, to) => {
    if (to - from > BLOCK) return load(from, to);
    if (block === undefined || from < block.from || to > block.from + block.bytes.length) {
      block = { from, bytes: await load(from, from + BLOCK) };
    }
    return block.bytes.slice(from - block.from, to - block.from);
  };
}

/** A `Blob` that holds nothing and reads from a file. Only its size and its parts can be asked for. */
class FileAsBlob extends Blob {
  readonly #file: BookFile;
  readonly #read: ReturnType<typeof createBlockReader>;

  constructor(file: BookFile) {
    super();
    this.#file = file;
    this.#read = createBlockReader(file);
  }

  override get size(): number {
    return this.#file.size;
  }

  override slice(from = 0, to = this.size): Blob {
    const part = new Blob();
    part.arrayBuffer = async () => (await this.#read(from, Math.min(to, this.size))).buffer;
    return part;
  }
}

/** Makes a `Blob` that reads from the file. */
export function readAsBlob(file: BookFile): Blob {
  return new FileAsBlob(file);
}
