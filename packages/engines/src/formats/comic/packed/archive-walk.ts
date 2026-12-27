// The way through an archive that lies in the memory of the unpacker. It leads from the beginning to the end, one file after the other.
import type { Bytes, Result } from "@app/core/contracts";
import { failDamaged, failNotUnpacked, failTooLarge, failWithPassword } from "@app/engines/books";
import { startUnpacker, type UnpackerDoor } from "../start-unpacker.ts";
import { isCutOff, isSolid } from "./archive-marks.ts";

/** What the unpacker needs beside the archive: its own tables, and what a file refers back to. */
const WORKING_BYTES = 48 * 1024 * 1024;
const MEMORY_STEP = 65_536;
/** So near its end the last block of an archive is looked for: some programs write something behind it. */
const TAIL = 65_536;

/** What the unpacker answers when it cannot go on (build/unpack.c). */
const REFUSALS: ReadonlyMap<number, () => Result<never>> = new Map([
  [-1, () => failDamaged("The archive is damaged.")],
  [-2, () => failWithPassword("The archive has a password.")],
  [-3, () => failNotUnpacked("The archive is packed in a way that nobody here knows.")],
]);

/** Goes through one archive, as often as it is asked to. */
export class ArchiveWalk {
  /** The number of the file that comes next. Behind the end and behind damage there is none. */
  next = Infinity;
  readonly #door: UnpackerDoor;
  readonly #address: number;
  readonly #size: number;

  private constructor(door: UnpackerDoor, address: number, size: number) {
    this.#door = door;
    this.#address = address;
    this.#size = size;
  }

  /**
   * Makes room for an archive of so many bytes.
   *
   * @throws RangeError when the device has no room for it.
   */
  static async create(size: number): Promise<ArchiveWalk> {
    const memory = Math.ceil((size + WORKING_BYTES) / MEMORY_STEP) * MEMORY_STEP;
    const door = await startUnpacker({ INITIAL_MEMORY: memory });
    const address = door._malloc(size);
    if (address === 0) throw new RangeError("There is no room for the archive.");
    return new ArchiveWalk(door, address, size);
  }

  /** Puts a piece of the archive where it belongs. */
  take(at: number, bytes: Bytes): void {
    this.#door.HEAPU8.set(bytes, this.#address + at);
  }

  /** Whether a file can only be unpacked after those before it. */
  isSolid(): boolean {
    return isSolid(this.#part(0, 64));
  }

  /** Whether the end of the archive is missing. */
  isCutOff(): boolean {
    return isCutOff(this.#part(0, 64), this.#part(this.#size - TAIL, this.#size));
  }

  goToBeginning(): void {
    this.#door._unpack_open(this.#address, this.#size);
    this.next = 0;
  }

  /** Goes to the next file. Returns nothing when there is one, else "end" or what is wrong. */
  goOn(): Result<never> | "end" | undefined {
    const answer = this.#door._unpack_next();
    this.next = answer === 1 ? this.next + 1 : Infinity;
    if (answer === 1) return undefined;
    return REFUSALS.get(answer)?.() ?? "end";
  }

  /** The path of the file that it stands at. */
  readPath(): string {
    const from = this.#door._unpack_name();
    if (from === 0) return "";
    const memory = this.#door.HEAPU8;
    return new TextDecoder().decode(memory.slice(from, memory.indexOf(0, from)));
  }

  /** How many bytes the file that it stands at says it has, unpacked. */
  readSize(): number {
    return Math.max(0, this.#door._unpack_size());
  }

  /** Unpacks the file that it stands at, once. */
  unpack(mostBytes: number): Result<Bytes> {
    const size = this.readSize();
    if (size > mostBytes) return failTooLarge(`A page has ${String(size)} bytes.`);
    const place = this.#door._malloc(Math.max(size, 1));
    if (place === 0) return failTooLarge("There is no room for a page.");
    const count = this.#door._unpack_read(place, size);
    const bytes = this.#door.HEAPU8.slice(place, place + size);
    this.#door._free(place);
    if (count !== size) return failDamaged("A page cannot be unpacked.");
    return { ok: true, value: bytes };
  }

  #part(from: number, to: number): Bytes {
    const [start, end] = [Math.max(0, from), Math.min(this.#size, to)];
    return this.#door.HEAPU8.slice(this.#address + start, this.#address + end);
  }
}
