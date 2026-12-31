// Makes a file out of the points that a voice has given: trims the silence at both ends, adds the pause of the sentence, and writes
// a WAV, which every browser plays.

/** Points in a second. */
export const RATE = 24_000;

/** The largest point that is written: above it the sound would crackle. */
const LOUDEST = 0.97;
/** The silence is looked for in blocks of a hundredth of a second. */
const BLOCK = 240;
/** So much is left before the first sound and behind the last one. */
const KEPT = 1440;
/** Below this part of the loudest point it is silence. */
const SILENT = 0.01;

const HEADER_BYTES = 44;
const BYTES_IN_A_POINT = 2;
const LARGEST = 32_767;

const peakOf = (points: Float32Array): number =>
  points.reduce((most, point) => Math.max(most, Math.abs(point)), 0);

/** Returns how loud each block is: the mean of its squares. */
function measureBlocks(points: Float32Array): readonly number[] {
  return Array.from({ length: Math.floor(points.length / BLOCK) }, (_, block) => {
    const part = points.subarray(block * BLOCK, (block + 1) * BLOCK);
    return part.reduce((sum, point) => sum + point * point, 0) / BLOCK;
  });
}

/** Cuts the silence off. The blocks beside a loud one count too, so that a soft "с" at the end stays. */
function trim(points: Float32Array, peak: number): Float32Array {
  const blocks = measureBlocks(points);
  const isLoud = (_: number, at: number): boolean => {
    const [before = 0, here = 0, after = 0] = [blocks[at - 1], blocks[at], blocks[at + 1]];
    return Math.sqrt((before / 2 + here + after / 2) / 2) > SILENT * peak;
  };
  const first = blocks.findIndex(isLoud);
  if (first === -1) return points;
  const last = blocks.findLastIndex(isLoud);
  return points.subarray(Math.max(0, first * BLOCK - KEPT), (last + 1) * BLOCK + KEPT);
}

function writeHeader(view: DataView, soundBytes: number): void {
  const write = (at: number, text: string): void => {
    for (const [index, letter] of Array.from(text).entries()) {
      view.setUint8(at + index, letter.charCodeAt(0));
    }
  };
  write(0, "RIFF");
  view.setUint32(4, HEADER_BYTES - 8 + soundBytes, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true); // the size of what follows, up to "data"
  view.setUint16(20, 1, true); // plain points
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * BYTES_IN_A_POINT, true);
  view.setUint16(32, BYTES_IN_A_POINT, true);
  view.setUint16(34, 8 * BYTES_IN_A_POINT, true);
  write(36, "data");
  view.setUint32(40, soundBytes, true);
}

/**
 * Writes the file.
 *
 * @param points - The sound, between -1 and 1.
 * @param pause - The silence behind it, in seconds.
 */
export function writeWave(points: Float32Array, pause: number): ArrayBuffer {
  const peak = peakOf(points);
  const heard = trim(points, peak);
  const size = peak > LOUDEST ? LOUDEST / peak : 1;
  const soundBytes = BYTES_IN_A_POINT * (heard.length + Math.round(pause * RATE));
  const file = new ArrayBuffer(HEADER_BYTES + soundBytes);
  const view = new DataView(file);
  writeHeader(view, soundBytes);
  for (const [at, point] of heard.entries()) {
    view.setInt16(HEADER_BYTES + BYTES_IN_A_POINT * at, Math.round(point * size * LARGEST), true);
  }
  return file;
}
