// What the sound in an MP4 is packed as: the first bytes that a decoder gets, which every packet is then read with. After ISO/IEC 14496-1 and -3.
import { type Bytes, charactersOf } from "@app/core/contracts";
import { viewOf } from "./boxes.ts";

/** What a decoder has to know once. */
export interface SoundKind {
  /** The same for sounds that can stand in one file. */
  readonly key: string;
  /** So many packets before a cut have to be played too, or the sound begins with a click. */
  readonly early: number;
}

/** AAC under its names in MPEG-4 and MPEG-2. An MP3 can stand here too, and cannot be cut like this. */
const AAC = [0x40, 0x66, 0x67, 0x68];
/** Two additions that repair the high tones out of the packet before: their sound needs one more. */
const WITH_REPAIR = [5, 29];
/** The newest form, in which only some packets can begin a file. */
const NEWEST = 42;
const DECODER_CONFIG = 4;
const DECODER_START = 5;
/** Below this rate AAC nearly always has the addition, and does not always say so. */
const SLOW = 24_000;

/** Reads the first entry of the list of kinds. `undefined`: we cannot cut such a sound. */
export function readSoundKind(entry: Bytes, rate: number): SoundKind | undefined {
  const name = charactersOf(entry.subarray(4, 8));
  // Every packet of it stands for itself.
  if (name === "alac") return { key: `alac ${[...entry].join()}`, early: 0 };
  if (name !== "mp4a") return undefined;
  const place = charactersOf(entry).indexOf("esds");
  if (place === -1) return undefined;
  const config = findDescriptor(entry.subarray(place + 8), DECODER_CONFIG);
  const start = config && findDescriptor(config.subarray(13), DECODER_START);
  if (!start || !AAC.includes(config[0] ?? 0)) return undefined;
  const type = typeOf(start);
  if (type === NEWEST) return undefined;
  const early = WITH_REPAIR.includes(type) || rate <= SLOW ? 2 : 1;
  return { key: `aac ${String(rate)} ${[...start].join()}`, early };
}

function typeOf(start: Bytes): number {
  const [first = 0, second = 0] = start;
  const type = first >> 3;
  return type === 31 ? 32 + (((first & 7) << 3) | (second >> 5)) : type;
}

/** Looks for a description by its number. That of the whole stream lies around the others, and begins with three bytes of its own. */
function findDescriptor(bytes: Bytes, wanted: number): Bytes | undefined {
  let at = 0;
  while (at + 2 <= bytes.length) {
    const number = bytes[at];
    let size = 0;
    let more = true;
    at += 1;
    while (more && at < bytes.length) {
      const byte = bytes[at] ?? 0;
      size = size * 128 + (byte & 127);
      more = byte > 127;
      at += 1;
    }
    if (number === wanted) return bytes.subarray(at, at + size);
    at += number === 3 ? 3 : size;
  }
  return undefined;
}

/** Returns the first entry of the list, as bytes. A second one means that the sound changes its kind in the middle. */
export function firstEntry(list: Bytes): Bytes | undefined {
  const view = viewOf(list);
  if (list.length < 16 || view.getUint32(4) !== 1) return undefined;
  return list.slice(8, 8 + view.getUint32(8));
}
