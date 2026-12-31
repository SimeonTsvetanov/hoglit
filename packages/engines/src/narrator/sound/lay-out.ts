// The arithmetic between the two networks of a voice: the first says how long each sign lasts, the second makes the sound of every
// moment. As in the original (licence.txt), so that the second gets what it was trained with.

/** The signs of the voices, each by its number. */
const SIGNS =
  "$;:,.!?¡¿—…\"«»“” ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʦɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘'\u0329'ᵻ";
const NUMBERS = new Map(Array.from(SIGNS).map((sign, number) => [sign, number]));

/** Returns the numbers of the signs, behind the 0 that begins every text. What no voice knows is left out. */
export const numberSounds = (sounds: string): readonly number[] => [
  0,
  ...Array.from(sounds.replaceAll("-", " ")).flatMap((sign) => NUMBERS.get(sign) ?? []),
];

/** So many points of sound belong to one moment. */
export const POINTS_IN_A_MOMENT = 256;

/** What the second network is told of every moment. */
export interface Moments {
  /** The number of the sign that is said then. */
  readonly signs: BigInt64Array;
  /** Four numbers for each moment: where in its sign it lies, and how long that is. */
  readonly places: Float32Array;
}

/** The largest logarithm of a length that is believed. */
const LONGEST = 5.5;

/** Returns how many moments each sign lasts. The first network says a logarithm, and whether the sign is heard at all. */
function readLengths(answer: ArrayLike<number>, speed: number): readonly number[] {
  return Array.from({ length: answer.length / 2 }, (_, sign) => {
    const long = Math.expm1(Math.min(LONGEST, Math.max(0, answer[2 * sign] ?? 0))) / speed;
    const isHeard = (answer[2 * sign + 1] ?? 0) > 0;
    const least = sign === 0 ? 1 : 0;
    return isHeard ? Math.max(1, Math.round(long)) : least;
  });
}

/**
 * Spreads the signs over the moments.
 *
 * @param answer - Two numbers for each sign, from the first network.
 * @param speed - 1 is how the voice speaks by itself.
 */
export function layOut(answer: ArrayLike<number>, speed: number): Moments {
  const lengths = readLengths(answer, speed);
  const count = lengths.reduce((sum, length) => sum + length, 0);
  const signs = new BigInt64Array(count);
  const places = new Float32Array(4 * count);
  let moment = 0;
  for (const [sign, length] of lengths.entries()) {
    for (let at = 0; at < length; at += 1) {
      const part = at / length;
      signs[moment] = BigInt(sign);
      places.set([part, 1 - part, Math.sin(Math.PI * part), Math.log1p(length) / 4], 4 * moment);
      moment += 1;
    }
  }
  return { signs, places };
}

/** A generator of numbers between 0 and 1 that always gives the same ones: a sentence sounds alike each time. */
function createDice(): () => number {
  let state = 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1) + 0x6d_2b_79_f5;
    const mixed = state ^ (state + Math.imul(state ^ (state >>> 7), state | 61));
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Returns noise (normal, of the size 1), out of which the network carves the sound. */
export function makeNoise(count: number): Float32Array {
  const roll = createDice();
  const noise = new Float32Array(count);
  for (let at = 0; at < count; at += 2) {
    const size = Math.sqrt(-2 * Math.log(1 - roll()));
    const turn = 2 * Math.PI * roll();
    noise[at] = size * Math.cos(turn);
    if (at + 1 < count) noise[at + 1] = size * Math.sin(turn);
  }
  return noise;
}
