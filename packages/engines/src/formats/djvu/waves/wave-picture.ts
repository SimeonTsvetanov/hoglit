// A picture that is packed as waves (IW44): a photo, the paper of a page, or the colours of its letters. It comes in one part or in
// several, each of which makes it more exact.
import type { Bytes } from "@app/core/contracts";
import { ZpDecoder } from "../coder/zp-decoder.ts";
import { MOST_POINTS_OF_PHOTO } from "../limits.ts";
import type { Colours } from "../page/colours.ts";
import { SIDE } from "./bands.ts";
import { WaveReader } from "./read-waves.ts";
import { type Size, undoWaves } from "./undo-waves.ts";

/** A picture on its way. */
export class WavePicture {
  #size: Size = { width: 0, height: 0 };
  /** The light, and behind it the two colours of a picture that has any. */
  #readers: readonly WaveReader[] = [];
  /** So many bands come before the colours begin. */
  #delay = 0;
  #parts = 0;

  /** The size in points. 0 by 0 until the first part is there. */
  get size(): Size {
    return this.#size;
  }

  /** Takes the next part. Returns whether it fits: after one that does not, no other one does. */
  add(part: Bytes): boolean {
    const [number, bands = 0] = part;
    if (number !== this.#parts || (number === 0 && !this.#begin(part))) return false;
    this.#parts += 1;
    const coder = new ZpDecoder(part.subarray(number === 0 ? 9 : 2));
    const [light, ...colours] = this.#readers;
    for (let band = 0; band < bands && !coder.isLost; band += 1) {
      light?.readBand(coder);
      if (this.#delay > 0) this.#delay -= 1;
      else for (const colour of colours) colour.readBand(coder);
    }
    return true;
  }

  /** The first part says how large the picture is, and whether it has colours. */
  #begin(part: Bytes): boolean {
    if (part.length < 9) return false;
    const { buffer, byteOffset } = part;
    const view = new DataView(buffer, byteOffset);
    const [width, height] = [view.getUint16(4), view.getUint16(6)];
    if (width * height === 0 || width * height > MOST_POINTS_OF_PHOTO) return false;
    const blocks = Math.ceil(width / SIDE) * Math.ceil(height / SIDE);
    const isGrey = view.getUint8(2) >= 0x80;
    this.#size = { width, height };
    this.#readers = Array.from({ length: isGrey ? 1 : 3 }, () => new WaveReader(blocks));
    this.#delay = view.getUint8(8) & 0x7f;
    return true;
  }

  /**
   * Makes the points, from the lowest row up.
   *
   * @param every - Only every so many points across and up, for a smaller picture: 1, 2, 4, 8 or 16.
   */
  paint(every: number): Colours {
    const [light, blue, red] = this.#readers.map(({ waves }) =>
      undoWaves(waves, this.#size, every),
    );
    const width = Math.ceil(this.#size.width / every);
    const height = Math.ceil(this.#size.height / every);
    const points = new Uint8ClampedArray(width * height * 3);
    for (let at = 0, to = 0; to < points.length; at += 1, to += 3) {
      const bright = round(light?.[at]);
      if (blue === undefined || red === undefined) {
        points.fill(127 - bright, to, to + 3);
        continue;
      }
      const [toBlue, toRed] = [round(blue[at]), round(red[at])];
      const green = bright + 128 - (toBlue >> 2);
      points[to] = bright + 128 + toRed + (toRed >> 1);
      points[to + 1] = green - ((toRed + (toRed >> 1)) >> 1);
      points[to + 2] = green + (toBlue << 1);
    }
    return { width, height, points };
  }
}

/** Takes away the six bits behind the point. */
const round = (point = 0): number => Math.max(-128, Math.min(127, (point + 32) >> 6));
