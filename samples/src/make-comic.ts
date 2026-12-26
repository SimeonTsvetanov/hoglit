// Makes the parts of a comic: pages that are real pictures, and the archive of a CBT. A CBZ is a plain ZIP: `packZip`.
import { crc32, deflateSync } from "node:zlib";
import type { Files } from "./files.ts";

/** One colour: red, green and blue, each from 0 to 255. */
export type Rgb = readonly [number, number, number];

/** What a page looks like. */
export interface PageLook {
  readonly width: number;
  readonly height: number;
  /** From the top to the bottom, in bands that are equally high. At least one, so that a test can tell where on the page it is. */
  readonly colours: readonly Rgb[];
}

const PNG_MARK = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

/** Returns a page as a PNG that every browser draws. */
export function makePage({ width, height, colours }: PageLook): Uint8Array<ArrayBuffer> {
  const size = Buffer.alloc(8);
  size.writeUInt32BE(width, 0);
  size.writeUInt32BE(height, 4);
  // Eight bits for each point, which are the number of its colour in the list.
  const header = Buffer.concat([size, Uint8Array.of(8, 3, 0, 0, 0)]);
  const rows = Buffer.alloc((width + 1) * height);
  for (let row = 0; row < height; row += 1) {
    const colour = Math.floor((row * colours.length) / height);
    rows.fill(colour, row * (width + 1) + 1, (row + 1) * (width + 1)); // the first byte of a row stays 0: nothing is reckoned from the row above
  }
  return new Uint8Array(
    Buffer.concat([
      PNG_MARK,
      writeChunk("IHDR", header),
      writeChunk("PLTE", Uint8Array.from(colours.flat())),
      writeChunk("IDAT", deflateSync(rows)),
      writeChunk("IEND", new Uint8Array()),
    ]),
  );
}

function writeChunk(kind: string, bytes: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(kind), bytes]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(bytes.length);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, sum]);
}

const BLOCK = 512;

/** Returns a tar with these files, in this order. A name longer than its field stands in a block of its own, as GNU tar writes it. */
export function packTar(files: Files): Uint8Array<ArrayBuffer> {
  const parts = [...files].flatMap(([path, bytes]) => {
    const name = Buffer.from(path);
    const long = name.length > 100 ? writeEntry("././@LongLink", name, "L") : [];
    return [...long, ...writeEntry(path, bytes, "0")];
  });
  return new Uint8Array(Buffer.concat([...parts, Buffer.alloc(BLOCK * 2)]));
}

function writeEntry(path: string, bytes: Uint8Array, kind: string): readonly Uint8Array[] {
  const header = Buffer.alloc(BLOCK);
  header.write(path, 0, 100);
  header.write("0000644\0", 100);
  header.write(`${bytes.length.toString(8).padStart(11, "0")}\0`, 124);
  header.write(`${"0".repeat(11)}\0`, 136); // no day, so that the same files give the same bytes
  header.write(" ".repeat(8), 148);
  header.write(kind, 156);
  header.write("ustar\0", 257);
  header.write("00", 263);
  const sum = header.reduce((all, byte) => all + byte, 0);
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  return [header, bytes, Buffer.alloc((BLOCK - (bytes.length % BLOCK)) % BLOCK)];
}
