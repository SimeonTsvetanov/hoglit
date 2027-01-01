// Reads the waves of one colour of a picture. They come in rounds: each makes every wave a little more exact, so that a picture can be
// shown before all of it is there. A round goes through the bands, and a band through all blocks.
import type { ZpDecoder } from "../coder/zp-decoder.ts";
import { type Band, BANDS, FIRST_STEPS, GROUP, WAVES } from "./bands.ts";

/** What is known of a wave before a round: nothing that this round could change, that it may begin, or that it is there. */
const [STILL, MAY_BEGIN, THERE] = [0, 1, 2];
/** From here on a step is so large that no wave can have it. */
const TOO_LARGE = 0x80_00;
/** The signs of waves cannot be foreseen. In pictures the interval is divided in this way for them. */
const EIGHTHS = 3;

/** The waves of one colour, and what the coder has learned about them. */
export class WaveReader {
  /** All waves, block after block: from the lowest row of blocks up, and in a row from the left. */
  readonly waves: Int16Array;
  readonly #steps = [...FIRST_STEPS];
  #band = 0;
  readonly #ofBand = new Uint8Array(1);
  readonly #ofGroup = new Uint8Array(80);
  readonly #ofWave = new Uint8Array(16);
  readonly #ofSize = new Uint8Array(1);
  /** What is known of each wave in the band of one block, and of each group. */
  readonly #known = new Uint8Array(256);
  readonly #knownOfGroup = new Uint8Array(16);

  constructor(blocks: number) {
    this.waves = new Int16Array(blocks * WAVES);
  }

  /** Reads the next band of all blocks. */
  readBand(coder: ZpDecoder): void {
    const band = BANDS[this.#band];
    if (band === undefined) return;
    const steps = band.steps.map((step) => this.#steps[step] ?? 0);
    if (steps.some((step) => step > 0 && step < TOO_LARGE)) {
      for (let block = 0; block < this.waves.length; block += WAVES) {
        this.#readBlock(coder, block, band, steps);
      }
    }
    for (const step of new Set(band.steps)) this.#steps[step] = (this.#steps[step] ?? 0) >> 1;
    this.#band = (this.#band + 1) % BANDS.length;
  }

  #readBlock(coder: ZpDecoder, block: number, band: Band, steps: readonly number[]): void {
    const begin = block + band.firstGroup * GROUP;
    const known = this.#look(begin, band.groups, steps);
    const isThere = (known & THERE) !== 0;
    const isWorthIt =
      band.groups < 16 ||
      isThere ||
      ((known & MAY_BEGIN) !== 0 && coder.decide(this.#ofBand, 0) === 1);
    if (isWorthIt) {
      const waking = this.#findWaking(coder, block, band, isThere);
      for (let group = 0; group < band.groups; group += 1) {
        if ((waking & (1 << group)) !== 0) this.#beginWaves(coder, begin, group, steps);
      }
    }
    if (isThere) this.#refineWaves(coder, begin, band.groups * GROUP, steps);
  }

  /** Notes what is known of each wave, and returns what is known of any of them. */
  #look(begin: number, groups: number, steps: readonly number[]): number {
    let all = STILL;
    for (let group = 0; group < groups; group += 1) {
      let ofGroup = STILL;
      for (let wave = 0; wave < GROUP; wave += 1) {
        const step = steps[wave] ?? 0;
        const at = group * GROUP + wave;
        let known = STILL;
        if (step > 0 && step < TOO_LARGE) known = this.waves[begin + at] === 0 ? MAY_BEGIN : THERE;
        this.#known[at] = known;
        ofGroup |= known;
      }
      this.#knownOfGroup[group] = ofGroup;
      all |= ofGroup;
    }
    return all;
  }

  /** Reads in which groups a wave begins, as one bit for each. Where the coarser waves are, finer ones are likely. */
  #findWaking(coder: ZpDecoder, block: number, band: Band, isThere: boolean): number {
    const kinds = this.#band * 8 + (isThere ? 4 : 0);
    let waking = 0;
    for (let group = 0; group < band.groups; group += 1) {
      if (((this.#knownOfGroup[group] ?? 0) & MAY_BEGIN) === 0) continue;
      const coarser = this.#band === 0 ? 0 : this.#countFour(block + (band.firstGroup + group) * 4);
      if (coder.decide(this.#ofGroup, kinds + Math.min(coarser, 3)) === 1) waking |= 1 << group;
    }
    return waking;
  }

  /** Counts which of four waves are there. */
  #countFour(from: number): number {
    let count = 0;
    for (let at = from; at < from + 4; at += 1) {
      if (this.waves[at] !== 0) count += 1;
    }
    return count;
  }

  #beginWaves(coder: ZpDecoder, begin: number, group: number, steps: readonly number[]): void {
    const from = group * GROUP;
    const kinds = ((this.#knownOfGroup[group] ?? 0) & THERE) === 0 ? 0 : 8;
    let waiting = 0;
    for (let at = from; at < from + GROUP; at += 1) if (this.#known[at] === MAY_BEGIN) waiting += 1;
    for (let wave = 0; wave < GROUP; wave += 1) {
      if (this.#known[from + wave] !== MAY_BEGIN) continue;
      if (coder.decide(this.#ofWave, kinds + Math.min(waiting, 7)) === 1) {
        const size = ((steps[wave] ?? 0) * 3) >> 1;
        this.waves[begin + from + wave] = coder.decideEvenly(EIGHTHS) === 1 ? -size : size;
        waiting = 0;
      } else if (waiting > 0) {
        waiting -= 1;
      }
    }
  }

  /** Makes each wave that was there before this round larger or smaller by half a step. */
  #refineWaves(coder: ZpDecoder, begin: number, count: number, steps: readonly number[]): void {
    for (let at = 0; at < count; at += 1) {
      if (this.#known[at] !== THERE) continue;
      const wave = this.waves[begin + at] ?? 0;
      const step = steps[at % GROUP] ?? 0;
      const size = Math.abs(wave);
      const isLarger =
        (size <= step * 3 ? coder.decide(this.#ofSize, 0) : coder.decideEvenly(EIGHTHS)) === 1;
      const next = isLarger ? size + (step >> 1) : size - step + (step >> 1);
      this.waves[begin + at] = wave < 0 ? -next : next;
    }
  }
}
