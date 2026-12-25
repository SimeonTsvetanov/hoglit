// How large a picture is, read from its first bytes. A file of a thousand bytes can hold a picture of 22,000 by 22,000, and
// the browser takes four bytes of memory for each of its points: two gigabytes, at every start, when it is a cover.
import type { Bytes } from "./book-file.ts";

/** What a picture says about itself. */
interface PictureSize {
  /** By its bytes, whatever the file says that it is. */
  readonly mediaType: "image/gif" | "image/jpeg" | "image/png" | "image/webp";
  /** In points. */
  readonly width: number;
  readonly height: number;
}

/**
 * Reads how large a picture is.
 *
 * @returns `undefined` for bytes that are none of the four kinds, or that end too early. A drawing (SVG) is one of them: it has
 * no size that says how much work it is.
 *
 * @example
 * const size = measurePicture(bytes);
 * if (size === undefined || size.width * size.height > MOST_POINTS) return undefined;
 */
export function measurePicture(bytes: Bytes): PictureSize | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (const [mediaType, measure] of KINDS) {
    try {
      const size = measure(view);
      if (size !== undefined) return { mediaType, ...size };
    } catch {
      return undefined; // because the bytes end before the size
    }
  }
  return undefined;
}

type Measure = (view: DataView) => Pick<PictureSize, "width" | "height"> | undefined;

const PNG_BEGINS = 0x89_50_4e_47;

const measurePng: Measure = (view) =>
  view.getUint32(0) === PNG_BEGINS
    ? { width: view.getUint32(16), height: view.getUint32(20) }
    : undefined;

const measureGif: Measure = (view) =>
  wordAt(view, 0, 4) === "GIF8"
    ? { width: view.getUint16(6, true), height: view.getUint16(8, true) }
    : undefined;

/** Walks from part to part until the one that begins the picture. Each begins with FF, its kind, and its length. */
const measureJpeg: Measure = (view) => {
  if (view.getUint16(0) !== 0xff_d8) return undefined;
  let at = 2;
  for (;;) {
    while (view.getUint8(at) !== 0xff) at += 1;
    while (view.getUint8(at) === 0xff) at += 1;
    const kind = view.getUint8(at);
    if (isFrame(kind)) return { width: view.getUint16(at + 6), height: view.getUint16(at + 4) };
    at += 1 + (isAlone(kind) ? 0 : view.getUint16(at + 1));
  }
};

/** The kinds 0xC0 to 0xCF begin a picture, but for three: two tables, and one that nobody uses. */
const isFrame = (kind: number): boolean =>
  kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind);

/** Parts without a length: a beginning, an end, a mark to begin again. */
const isAlone = (kind: number): boolean => kind === 0x01 || (kind >= 0xd0 && kind <= 0xd9);

/** WebP has three kinds of its own: with losses, without, and with more than one part. */
const measureWebp: Measure = (view) => {
  if (wordAt(view, 0, 4) !== "RIFF" || wordAt(view, 8, 4) !== "WEBP") return undefined;
  switch (wordAt(view, 12, 4)) {
    case "VP8 ":
      return {
        width: view.getUint16(26, true) & 0x3f_ff,
        height: view.getUint16(28, true) & 0x3f_ff,
      };
    case "VP8L": {
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3f_ff) + 1, height: ((bits >>> 14) & 0x3f_ff) + 1 };
    }
    case "VP8X":
      return {
        width: (view.getUint32(24, true) & 0xff_ff_ff) + 1,
        height: (view.getUint32(26, true) >>> 8) + 1,
      };
    default:
      return undefined;
  }
};

const KINDS = [
  ["image/png", measurePng],
  ["image/jpeg", measureJpeg],
  ["image/gif", measureGif],
  ["image/webp", measureWebp],
] as const satisfies readonly (readonly [PictureSize["mediaType"], Measure])[];

const wordAt = (view: DataView, at: number, length: number): string =>
  String.fromCharCode(...Array.from({ length }, (_, next) => view.getUint8(at + next)));
