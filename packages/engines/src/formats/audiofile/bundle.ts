// Several files as one: the bundle. An audiobook often comes as a file for each chapter, and everywhere else in the app a book
// is one file. So its files are kept one behind the other, whole and unchanged, after a list of their names and sizes.
import type { BookFile, Bytes, NamedFile, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge } from "./failures.ts";
import { BUNDLE_MARK } from "./knows-sound.ts";
import { SOUND_LIMITS } from "./limits.ts";

/** After the mark stands how long the list is, in so many digits and a line break. */
const DIGITS = 8;
const LIST_AT = BUNDLE_MARK.length + DIGITS + 1;

/** A file in a bundle, and where it lies there. */
export interface BundledFile extends NamedFile {
  readonly from: number;
}

/** What the list says of one file. */
interface ListedFile {
  readonly name: string;
  readonly size: number;
}

/** Returns where each of the files begins when they lie one behind the other from `at` on. */
function startsOf(files: readonly ListedFile[], at: number): readonly number[] {
  let from = at;
  return files.map(({ size }) => {
    const start = from;
    from += size;
    return start;
  });
}

/**
 * Makes one file of several, in this order. It reads from them when it is read. The same files in the same order always make
 * the same bytes, so a book that is added twice is found again.
 */
export function bundleFiles(files: readonly NamedFile[]): BookFile {
  const list = new TextEncoder().encode(
    JSON.stringify(files.map(({ name, size }) => ({ name, size }))),
  );
  const length = String(list.length).padStart(DIGITS, "0");
  const head = new Uint8Array([...new TextEncoder().encode(`${BUNDLE_MARK}${length}\n`), ...list]);
  const all: readonly NamedFile[] = [
    { name: "the list", size: head.length, read: readOf(head) },
    ...files,
  ];
  const starts = startsOf(all, 0);
  // A picked file is an object of its own kind, so its `read` is called and not copied.
  const placed = all.map((file, at): BundledFile => ({
    name: file.name,
    size: file.size,
    read: (from, to) => file.read(from, to),
    from: starts[at] ?? 0,
  }));
  const size = all.reduce((sum, file) => sum + file.size, 0);
  return { size, read: (from, to) => readAcross(placed, from, Math.min(to, size)) };
}

const readOf =
  (bytes: Bytes): BookFile["read"] =>
  (from, to) =>
    Promise.resolve({ ok: true, value: bytes.slice(from, to) });

/** Reads a stretch that can begin in one file and end in another. */
async function readAcross(
  files: readonly BundledFile[],
  from: number,
  to: number,
): Promise<Result<Bytes>> {
  const all = new Uint8Array(Math.max(0, to - from));
  for (const file of files) {
    const begin = Math.max(from, file.from);
    const end = Math.min(to, file.from + file.size);
    if (begin >= end) continue;
    const read = await file.read(begin - file.from, end - file.from);
    if (!read.ok) return read;
    if (read.value.length !== end - begin) {
      return failDamaged(`${file.name} is shorter than it says.`);
    }
    all.set(read.value, begin - from);
  }
  return { ok: true, value: all };
}

/** Says whether a file is a bundle, by its beginning. */
export function isBundle(firstBytes: Bytes): boolean {
  return new TextDecoder().decode(firstBytes.subarray(0, BUNDLE_MARK.length)) === BUNDLE_MARK;
}

/** Returns the files in a bundle, in their order. */
export async function openBundle(file: BookFile): Promise<Result<readonly BundledFile[]>> {
  const head = await file.read(0, LIST_AT);
  if (!head.ok) return head;
  const length = Number(new TextDecoder().decode(head.value.subarray(BUNDLE_MARK.length)));
  if (!Number.isInteger(length)) return failDamaged("The length of its list is no number.");
  if (length > SOUND_LIMITS.listBytes) return failTooLarge(`Its list has ${String(length)} bytes.`);
  const read = await file.read(LIST_AT, LIST_AT + length);
  if (!read.ok) return read;
  const list = parseList(new TextDecoder().decode(read.value));
  if (list === undefined) return failDamaged("Its list of files cannot be read.");
  if (list.length > SOUND_LIMITS.fileCount) return failTooLarge("It holds too many files.");
  const starts = startsOf([...list, { name: "the end", size: 0 }], LIST_AT + length);
  if (starts.at(-1) !== file.size) return failDamaged("Its files are not all there.");
  const files = list.map(({ name, size }, at): BundledFile => {
    const start = starts[at] ?? 0;
    const read: BookFile["read"] = (from, to) =>
      file.read(start + from, start + Math.min(to, size));
    return { name, size, read, from: start };
  });
  return { ok: true, value: files };
}

function parseList(text: string): readonly ListedFile[] | undefined {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) && list.every(isListed) ? list : undefined;
  } catch {
    return undefined; // because the caller says that it is damaged
  }
}

function isListed(value: unknown): value is ListedFile {
  if (typeof value !== "object" || value === null) return false;
  const { name, size } = value as Partial<Record<keyof ListedFile, unknown>>;
  return typeof name === "string" && Number.isSafeInteger(size) && Number(size) >= 0;
}
