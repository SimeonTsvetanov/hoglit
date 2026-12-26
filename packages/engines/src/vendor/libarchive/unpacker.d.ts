// The types of unpacker.js, written by us: they say what stands in build/unpack.c. Only a worker can load it.

/* eslint-disable @typescript-eslint/naming-convention -- the compiler of the C code gives these names */

/** The unpacker with a memory of its own. An address is a place in that memory. */
export interface UnpackerDoor {
  /** The memory. When it grows this is another object, so ask for it anew after each call. */
  readonly HEAPU8: Uint8Array<ArrayBuffer>;
  /** Returns the address of a free place, or 0 when there is none. */
  readonly _malloc: (bytes: number) => number;
  readonly _free: (address: number) => void;
  /** Goes to the beginning of the archive there. Returns 0, or -1 for something that is none. */
  readonly _unpack_open: (address: number, bytes: number) => number;
  /** Goes to the next file. Returns 1 for one, 0 at the end, -1 for damage, -2 for a password, -3 for an unknown way of packing. */
  readonly _unpack_next: () => number;
  /** The address of its path, which ends with a zero. */
  readonly _unpack_name: () => number;
  /** How many bytes it has when it is unpacked. */
  readonly _unpack_size: () => number;
  /** Unpacks it there. Returns how many bytes came: fewer than its size when it is damaged. */
  readonly _unpack_read: (address: number, bytes: number) => number;
}

/** Starts an unpacker whose memory has so many bytes at the beginning, a multiple of 65,536. */
// eslint-disable-next-line no-restricted-syntax -- the file that the compiler writes has only a default export
export default function startUnpacker(options: {
  readonly INITIAL_MEMORY: number;
}): Promise<UnpackerDoor>;
