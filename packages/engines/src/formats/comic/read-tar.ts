// The files in a tar: one behind the other, each with a header of 512 bytes, and nothing is packed. There is no list, so the headers are
// visited one by one.
import { type BookFile, type Bytes, charactersOf, type Result } from "@app/core/contracts";
import { type ArchiveLimits, failDamaged, failTooLarge } from "@app/engines/books";

/** The files that hold the pages, whatever archive they lie in. */
export interface PageFiles {
  /** The paths of all files, in the order of the archive. */
  readonly paths: readonly string[];
  /** Reads one of them anew each time. */
  readonly read: (path: string) => Promise<Result<Bytes>>;
}

const BLOCK = 512;
/** The kinds of what follows a header: a file, also as very old programs write it. A folder or a link is none. */
const FILE_KINDS = new Set(["0", "\0", "7"]);
/** What follows is the name of the next file, because it was too long for its header. */
const LONG_NAME = "L";

interface TarFile {
  readonly from: number;
  readonly size: number;
}

/** Reads where each file lies. */
export async function openTar(file: BookFile, limits: ArchiveLimits): Promise<Result<PageFiles>> {
  if (file.size > limits.fileBytes) return failTooLarge(`The file has ${String(file.size)} bytes.`);
  const files = new Map<string, TarFile>();
  let at = 0;
  let longName: string | undefined;
  let hasEnd = false;
  for (let count = 0; at + BLOCK <= file.size; count += 1) {
    if (count > limits.fileCount) return failTooLarge("It holds too many files.");
    const block = await file.read(at, at + BLOCK);
    if (!block.ok) return block;
    const header = readHeader(block.value);
    if (header === undefined) {
      hasEnd = true;
      break;
    }
    const from = at + BLOCK;
    if (Number.isNaN(header.size)) return failDamaged(`The header at ${String(at)} has no size.`);
    at = from + Math.ceil(header.size / BLOCK) * BLOCK;
    if (header.kind === LONG_NAME) {
      const name = await file.read(from, from + Math.min(header.size, BLOCK * 8));
      if (!name.ok) return name;
      longName = nameIn(name.value);
      continue;
    }
    if (FILE_KINDS.has(header.kind)) {
      files.set(longName ?? header.name, { from, size: header.size });
    }
    longName = undefined;
  }
  // Half a download would open as a shorter comic, and nobody would know.
  if (!hasEnd && at !== file.size) return failDamaged("The file ends in the middle of a page.");
  return {
    ok: true,
    value: { paths: [...files.keys()], read: (path) => readFile(file, files.get(path), limits) },
  };
}

async function readFile(
  tar: BookFile,
  one: TarFile | undefined,
  limits: ArchiveLimits,
): Promise<Result<Bytes>> {
  if (one === undefined) return failDamaged("The archive holds no such file.");
  if (one.size > limits.unpackedBytesOfOne) {
    return failTooLarge(`A page has ${String(one.size)} bytes.`);
  }
  return tar.read(one.from, one.from + one.size);
}

interface TarHeader {
  readonly name: string;
  /** Not a number when it is damaged. */
  readonly size: number;
  readonly kind: string;
}

function readHeader(block: Bytes): TarHeader | undefined {
  if (block.length < BLOCK || block[0] === 0) return undefined;
  const text = charactersOf(block);
  const isNew = text.startsWith("ustar\0", 257); // an older mark has other things in the place of the folder
  const folder = isNew ? nameIn(block.subarray(345, 500)) : "";
  const name = nameIn(block.subarray(0, 100));
  return {
    name: folder === "" ? name : `${folder}/${name}`,
    size: Number.parseInt(text.slice(124, 136).replaceAll("\0", " ").trim(), 8),
    kind: text.charAt(156),
  };
}

/** A name ends at its first zero. */
function nameIn(bytes: Bytes): string {
  const end = bytes.indexOf(0);
  return new TextDecoder().decode(end === -1 ? bytes : bytes.subarray(0, end));
}
