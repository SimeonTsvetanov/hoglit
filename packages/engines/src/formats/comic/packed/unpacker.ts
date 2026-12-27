// Lists and unpacks the files of an archive in any order. The archive has only one, so this remembers where each file comes, and keeps
// what it had to unpack on its way to another one.
import type { Bytes, Result } from "@app/core/contracts";
import { type ArchiveLimits, failDamaged, failTooLarge } from "@app/engines/books";
import { KEPT_BYTES } from "../limits.ts";
import { ArchiveWalk } from "./archive-walk.ts";

/** An archive in the memory of the unpacker. */
export interface Unpacker {
  /** Puts a piece of the archive where it belongs. */
  readonly take: (at: number, bytes: Bytes) => void;
  /** Lists the paths of all files, once every piece is there. */
  readonly list: () => Result<readonly string[]>;
  /** Unpacks one of them. */
  readonly read: (path: string) => Promise<Result<Bytes>>;
}

/** Makes room for an archive of so many bytes. Of what it unpacks on its way, it keeps at most `mostKept` bytes. */
export async function createUnpacker(
  size: number,
  limits: ArchiveLimits,
  mostKept: number = KEPT_BYTES,
): Promise<Unpacker> {
  const walk = await ArchiveWalk.create(size);
  /** The number of each file, by its path. When two have the same, the later one counts, as in every other archive. */
  let numbers: ReadonlyMap<string, number> = new Map();
  /** What was unpacked on the way to another file. The browser may put it on the disk. */
  const kept = new Map<number, Blob>();
  let keptBytes = 0;

  /** Returns nothing when it stands at the file. */
  const goTo = (number: number): Result<never> | undefined => {
    const isSolid = walk.isSolid();
    if (walk.next > number) walk.goToBeginning();
    while (walk.next <= number) {
      const problem = walk.goOn();
      if (problem === "end") return failDamaged("The archive ends before the page.");
      if (problem !== undefined) return problem;
      const passed = walk.next - 1;
      if (!isSolid || passed === number || kept.has(passed)) continue;
      if (keptBytes + walk.readSize() > mostKept) continue; // it is unpacked again when somebody asks for it
      const bytes = walk.unpack(limits.unpackedBytesOfOne);
      if (!bytes.ok) continue;
      kept.set(passed, new Blob([bytes.value]));
      keptBytes += bytes.value.byteLength;
    }
    return undefined;
  };

  return {
    take: (at, bytes) => {
      walk.take(at, bytes);
    },
    list: () => {
      const found = listFiles(walk, limits);
      if (!found.ok) return found;
      numbers = found.value;
      return { ok: true, value: [...numbers.keys()] };
    },
    read: async (path) => {
      const number = numbers.get(path);
      if (number === undefined) return failDamaged("The archive holds no such file.");
      const found = kept.get(number);
      if (found !== undefined) {
        return { ok: true, value: new Uint8Array(await found.arrayBuffer()) };
      }
      return goTo(number) ?? walk.unpack(limits.unpackedBytesOfOne);
    },
  };
}

function listFiles(
  walk: ArchiveWalk,
  { fileCount, unpackedBytes }: ArchiveLimits,
): Result<ReadonlyMap<string, number>> {
  const numbers = new Map<string, number>();
  let bytes = 0;
  walk.goToBeginning();
  for (;;) {
    const problem = walk.goOn();
    if (problem === "end") break;
    if (problem !== undefined) return problem;
    if (walk.next > fileCount) return failTooLarge("It holds too many files.");
    bytes += walk.readSize();
    if (bytes > unpackedBytes) return failTooLarge("Its files are too large together.");
    numbers.set(walk.readPath(), walk.next - 1);
  }
  // Half a download would open as a shorter comic, and nobody would know.
  if (walk.isCutOff()) return failDamaged("The end of the archive is missing.");
  return { ok: true, value: numbers };
}
