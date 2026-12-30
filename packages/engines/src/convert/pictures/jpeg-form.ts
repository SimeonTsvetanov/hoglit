// What stands in the head of a JPEG: its size, and whether a small e-ink reader can unpack it. Of the kinds of JPEG those readers
// know only the plain one. A "progressive" picture comes out blurred, or not at all.
import type { Bytes } from "@app/core/contracts";

/** What the head of a JPEG says. */
export interface JpegForm {
  readonly width: number;
  readonly height: number;
  /** Whether it is of the plain kind (baseline), in grey or in the three usual colours, with 8 bits for each. */
  readonly isPlain: boolean;
  /** Whether the file says that the picture has to be turned before it is shown. Many readers do not look. */
  readonly isTurned: boolean;
}

const SEGMENT = 0xff;
/** The start of a frame, one for each kind: 0 is the plain one. 4, 8 and 12 begin something else. */
const isFrame = (kind: number): boolean =>
  kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind);
/** Where the camera says how it was held. */
const EXIF = 0xe1;
const SCAN = 0xda;

/** Reads the head of a JPEG. `undefined`: it is none, or is broken. */
export function readJpegForm(bytes: Bytes): JpegForm | undefined {
  if (bytes[0] !== SEGMENT || bytes[1] !== 0xd8) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let isTurned = false;
  let at = 2;
  while (at + 10 < bytes.length) {
    if (bytes[at] !== SEGMENT) return undefined;
    const kind = bytes[at + 1] ?? 0;
    // Between two segments any number of filling bytes may stand.
    if (kind === SEGMENT) {
      at += 1;
      continue;
    }
    if (kind === SCAN) return undefined;
    if (isFrame(kind)) {
      const [bits, parts] = [bytes[at + 4], bytes[at + 9]];
      return {
        height: view.getUint16(at + 5),
        width: view.getUint16(at + 7),
        isPlain: kind === 0xc0 && bits === 8 && (parts === 1 || parts === 3),
        isTurned,
      };
    }
    if (kind === EXIF) {
      isTurned ||= saysTurned(bytes.subarray(at + 4, at + 2 + view.getUint16(at + 2)));
    }
    at += 2 + view.getUint16(at + 2);
  }
  return undefined;
}

const ORIENTATION = 0x0112;

/** Looks for the orientation in the list of the camera. Anything but 1 is a turned or a mirrored picture. */
function saysTurned(exif: Bytes): boolean {
  if (String.fromCharCode(...exif.subarray(0, 4)) !== "Exif" || exif.length < 22) return false;
  const view = new DataView(exif.buffer, exif.byteOffset + 6, exif.byteLength - 6);
  const isLittle = view.getUint16(0) === 0x4949;
  const list = view.getUint32(4, isLittle);
  if (list + 2 > view.byteLength) return false;
  const count = view.getUint16(list, isLittle);
  for (let index = 0; index < count; index += 1) {
    const entry = list + 2 + index * 12;
    if (entry + 12 > view.byteLength) return false;
    if (view.getUint16(entry, isLittle) === ORIENTATION) {
      return view.getUint16(entry + 8, isLittle) > 1;
    }
  }
  return false;
}
