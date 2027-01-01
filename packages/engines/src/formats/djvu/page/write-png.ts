// Writes a drawn page as a PNG. A worker has no canvas in every browser, and a page of letters is packed fast as it is.
import type { Bytes } from "@app/core/contracts";
import { checksumOf, joinBytes } from "@app/engines/books";
import type { Colours } from "./colours.ts";

const MARK = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
/** The kinds of pictures, by the numbers of the format. */
const [GREY, COLOURED] = [0, 2];

/** Writes the picture. One without colours takes a third of the room. */
export async function writePng({ width, height, points }: Colours): Promise<Bytes> {
  const isGrey = hasNoColour(points);
  const parts = isGrey ? 1 : 3;
  const length = width * parts;
  // Before each row stands how it was made ready for packing: not at all.
  const rows = new Uint8Array((length + 1) * height);
  for (let row = 0; row < height; row += 1) {
    const from = (height - 1 - row) * width * 3;
    const to = row * (length + 1) + 1;
    if (isGrey) for (let at = 0; at < width; at += 1) rows[to + at] = points[from + at * 3] ?? 0;
    else rows.set(points.subarray(from, from + length), to);
  }
  const head = new Uint8Array(13);
  const view = new DataView(head.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  head.set([8, isGrey ? GREY : COLOURED], 8);
  return joinBytes([
    MARK,
    writeChunk("IHDR", head),
    writeChunk("IDAT", await deflate(rows)),
    writeChunk("IEND", new Uint8Array()),
  ]);
}

function hasNoColour(points: Uint8ClampedArray): boolean {
  for (let at = 0; at < points.length; at += 3) {
    if (points[at] !== points[at + 1] || points[at] !== points[at + 2]) return false;
  }
  return true;
}

function writeChunk(name: string, bytes: Bytes): Bytes {
  const chunk = new Uint8Array(bytes.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, bytes.length);
  chunk.set(new TextEncoder().encode(name), 4);
  chunk.set(bytes, 8);
  view.setUint32(bytes.length + 8, checksumOf(chunk.subarray(4, bytes.length + 8)));
  return chunk;
}

async function deflate(bytes: Bytes): Promise<Bytes> {
  const packed = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(packed).arrayBuffer());
}
