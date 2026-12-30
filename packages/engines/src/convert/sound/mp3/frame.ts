// One frame of an MP3 (MPEG audio, layer 3): four bytes at its beginning say how long it is and how it is packed. After ISO/IEC 11172-3
// and 13818-3.
import type { Bytes } from "@app/core/contracts";

/** What the head of a frame says. */
export interface Frame {
  /** In bytes, with the head. */
  readonly size: number;
  /** Samples in a second. */
  readonly rate: number;
  /** Samples in this frame. */
  readonly samples: number;
  /** MPEG-1, for 32,000 samples in a second and more. Else MPEG-2 or 2.5, whose frames are half as long. */
  readonly isMpeg1: boolean;
  readonly isMono: boolean;
  /** Where the sound begins in it: behind the head, its checksum and the "side information". */
  readonly soundAt: number;
  /** Where the side information begins. */
  readonly sideAt: number;
}

/** What a frame says about itself before anything else. */
export const HEAD_BYTES = 4;
/** In thousands of bits a second, by the four bits in the head. The first means "any", which nobody writes, and the last is not allowed. */
const RATES_OF_MPEG1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const RATES_OF_MPEG2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE_RATES = [44_100, 48_000, 32_000];
/** By the two bits of the version: 2.5, one that does not exist, 2 and 1. */
const SLOWER_BY = [4, 0, 2, 1];
const LAYER_3 = 1;
const MONO = 3;

/** Reads the head of a frame, or says that none begins here. */
export function readFrame(bytes: Bytes, at: number): Frame | undefined {
  const [first = 0, second = 0, third = 0, fourth = 0] = bytes.subarray(at, at + HEAD_BYTES);
  if (first !== 0xff || (second & 0xe0) !== 0xe0) return undefined;
  const version = (second >> 3) & 3;
  const slowerBy = SLOWER_BY[version] ?? 0;
  const isMpeg1 = version === 3;
  const bits = (isMpeg1 ? RATES_OF_MPEG1 : RATES_OF_MPEG2)[third >> 4] ?? 0;
  const fullRate = SAMPLE_RATES[(third >> 2) & 3];
  if (((second >> 1) & 3) !== LAYER_3 || !slowerBy || !bits || fullRate === undefined) {
    return undefined;
  }
  const rate = fullRate / slowerBy;
  const isMono = fourth >> 6 === MONO;
  const sideAt = HEAD_BYTES + (second & 1 ? 0 : 2);
  const padding = (third >> 1) & 1;
  return {
    size: Math.floor(((isMpeg1 ? 144 : 72) * bits * 1000) / rate) + padding,
    rate,
    samples: isMpeg1 ? 1152 : 576,
    isMpeg1,
    isMono,
    sideAt,
    soundAt: sideAt + sideBytes(isMpeg1, isMono),
  };
}

function sideBytes(isMpeg1: boolean, isMono: boolean): number {
  if (isMpeg1) return isMono ? 17 : 32;
  return isMono ? 9 : 17;
}

/** Whether two frames can stand in one file. How many bits each has may change from frame to frame. */
export const isSameKind = (one: Frame, other: Frame): boolean =>
  one.rate === other.rate && one.isMpeg1 === other.isMpeg1 && one.isMono === other.isMono;

/**
 * Returns how many bytes of the sound of a frame stand in the frames before it. An encoder saves room there for a loud moment (the "bit reservoir"),
 * and so an MP3 cannot simply be cut between two frames.
 */
export function bytesBefore(bytes: Bytes, at: number, { sideAt, isMpeg1 }: Frame): number {
  const [first = 0, second = 0] = bytes.subarray(at + sideAt, at + sideAt + 2);
  return isMpeg1 ? (first << 1) | (second >> 7) : first;
}

/**
 * Makes a silent frame of the same kind as another one.
 *
 * @param head - The head of the other one.
 * @param room - How many bytes behind the side information are needed. The frame is as small as they allow.
 */
export function makeSilentFrame(head: Bytes, room: number): Bytes {
  for (let bits = 1; bits < RATES_OF_MPEG1.length; bits += 1) {
    const bytes = Uint8Array.from(head.subarray(0, HEAD_BYTES));
    bytes[1] = (head[1] ?? 0) | 1; // no checksum
    bytes[2] = (bits << 4) | ((head[2] ?? 0) & 0x0c); // the sample rate, and nothing to fill up
    bytes[3] = (head[3] ?? 0) & 0xcf; // no joint stereo
    const frame = readFrame(bytes, 0);
    if (frame === undefined || frame.size - frame.soundAt < room) continue;
    const silent = new Uint8Array(frame.size);
    silent.set(bytes);
    return silent;
  }
  throw new Error("No frame of an MP3 is as large as that.");
}
