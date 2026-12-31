// From the letters of a Bulgarian word to its sounds, in the signs of the voices: "градът" → "ɡradˈɤt".
import { countVowels, isVowel } from "./rules.ts";

/** One sound of a word on the way. */
interface Sound {
  sign: string;
  readonly isVowel: boolean;
  isSoft: boolean;
  readonly isStressed: boolean;
}

const VOWEL_SIGNS: Readonly<Partial<Record<string, string>>> = {
  а: "a",
  е: "ɛ",
  ѐ: "ɛ",
  и: "i",
  ѝ: "i",
  о: "ɔ",
  у: "u",
  ъ: "ɤ",
  ю: "u",
  я: "a",
};
const CONSONANT_SIGNS: Readonly<Partial<Record<string, string>>> = {
  б: "b",
  в: "v",
  г: "ɡ",
  д: "d",
  ж: "ʒ",
  з: "z",
  й: "j",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  ф: "f",
  х: "x",
  ц: "ʦ",
  ч: "ʧ",
  ш: "ʃ",
};
const TWO_LETTERS: Readonly<Partial<Record<string, string>>> = { дж: "ʤ", дз: "dz" };

const TO_VOICELESS: Readonly<Partial<Record<string, string>>> = {
  b: "p",
  d: "t",
  ɡ: "k",
  v: "f",
  z: "s",
  ʒ: "ʃ",
  dz: "ts",
  ʤ: "ʧ",
};
const TO_VOICED: Readonly<Partial<Record<string, string>>> = {
  p: "b",
  t: "d",
  k: "ɡ",
  f: "v",
  s: "z",
  ʃ: "ʒ",
  ts: "dz",
  ʧ: "ʤ",
  ʦ: "dz",
};
const isVoiced = (sign: string): boolean => sign in TO_VOICELESS;
const isVoiceless = (sign: string): boolean => sign in TO_VOICED || sign === "x";
const HUSHING = new Set(["ʒ", "ʃ", "ʧ", "ʤ"]);

const consonant = (sign: string): Sound => ({
  sign,
  isVowel: false,
  isSoft: false,
  isStressed: false,
});

/** How a word is said, beyond its letters. */
export interface Saying {
  /** The numbers of the stressed vowels, from 0. The last one is the main one. */
  readonly stresses: readonly number[];
  /** The word behind it, when both are said in one go: "в града". */
  readonly next?: string | undefined;
  /** Its last "а" or "я" is said as "ъ". */
  readonly endsInSchwa?: boolean;
}

/** "ю" and "я" soften what stands before them, and begin with "й" behind a vowel. */
function soften(sounds: Sound[], letterBefore: string): void {
  const last = sounds.at(-1);
  if (last === undefined || last.isVowel || last.sign === "j" || letterBefore === "ь") {
    sounds.push(consonant("j"));
  } else if (!HUSHING.has(last.sign)) last.isSoft = true;
}

/** "-тск-" and "-тств-" are said with "ц", but not in "отскоча". */
const isTs = (word: string, at: number): boolean =>
  /^т(?:ск|ств)/.test(word.slice(at)) && !word.slice(0, at + 1).endsWith("от");

function addLetter(sounds: Sound[], letter: string): void {
  const last = sounds.at(-1);
  if (letter === "щ") sounds.push(consonant("ʃ"), consonant("t"));
  else if (letter !== "ь") sounds.push(consonant(CONSONANT_SIGNS[letter] ?? ""));
  else if (last === undefined || last.isVowel) sounds.push(consonant("j"));
  else if (!HUSHING.has(last.sign)) last.isSoft = true;
}

function cutIntoSounds(word: string, { stresses, endsInSchwa = false }: Saying): Sound[] {
  const vowelCount = countVowels(word);
  const sounds: Sound[] = [];
  let vowel = 0;
  for (let at = 0; at < word.length; at += 1) {
    const letter = word.charAt(at);
    const two = TWO_LETTERS[word.slice(at, at + 2)];
    if (two !== undefined || isTs(word, at)) {
      sounds.push(consonant(two ?? "ʦ"));
      at += 1;
    } else if (isVowel(letter)) {
      if (letter === "ю" || letter === "я") soften(sounds, word.charAt(at - 1));
      const isSchwa = endsInSchwa && vowel === vowelCount - 1 && (letter === "а" || letter === "я");
      const sign = isSchwa ? "ɤ" : (VOWEL_SIGNS[letter] ?? "");
      sounds.push({ sign, isVowel: true, isSoft: false, isStressed: stresses.includes(vowel) });
      vowel += 1;
    } else addLetter(sounds, letter);
  }
  return sounds;
}

/** Makes consonants alike in voice, from the last to the first: "изток" → "истok". `next` is what follows, or a pause. */
function assimilate(sounds: readonly Sound[], next: string | undefined): void {
  let behind = next;
  for (const sound of sounds.toReversed()) {
    const isObstruent = !sound.isVowel && (isVoiced(sound.sign) || isVoiceless(sound.sign));
    if (isObstruent && (behind === undefined || isVoiceless(behind))) {
      sound.sign = TO_VOICELESS[sound.sign] ?? sound.sign;
    } else if (isObstruent && isVoiced(behind ?? "") && behind !== "v") {
      sound.sign = TO_VOICED[sound.sign] ?? sound.sign;
    }
    behind = isObstruent ? sound.sign : "";
  }
}

/** Returns the first sound of a word as it is said, or nothing for a vowel and for "л", "м", "н", "р", "й". */
function firstSound(word: string): string {
  const letters = Array.from(word.toLowerCase()).filter(
    (letter) => isVowel(letter) || letter in CONSONANT_SIGNS || letter === "щ" || letter === "ь",
  );
  const sounds = cutIntoSounds(letters.join(""), { stresses: [] });
  assimilate(sounds, "");
  const [first] = sounds;
  const isObstruent =
    first !== undefined && !first.isVowel && (isVoiced(first.sign) || isVoiceless(first.sign));
  return isObstruent ? first.sign : "";
}

/** "сш" is said as "шш", "зж" as "жж". */
function matchPlaces(sounds: readonly Sound[]): void {
  for (const [at, sound] of sounds.entries()) {
    const next = sounds[at + 1];
    if (next === undefined || sound.isVowel || next.isVowel || sound.isSoft) continue;
    if (sound.sign === "s" && (next.sign === "ʃ" || next.sign === "ʧ")) sound.sign = "ʃ";
    if (sound.sign === "z" && (next.sign === "ʒ" || next.sign === "ʤ")) sound.sign = "ʒ";
  }
}

/** Whether a sound is not heard between two others: "т" in "честно", "д" in "празник". */
function isSilent(sound: Sound, before: Sound | undefined, next: Sound | undefined): boolean {
  if (before === undefined || before.isVowel || next === undefined) return false;
  if (sound.isVowel || sound.isSoft || next.isVowel) return false;
  const around = `${before.sign}${sound.sign}${next.sign}`;
  return (
    ["stn", "stl", "ʃtn", "zdn", "zdd"].includes(around) ||
    (!next.isSoft && (around === "stt" || around === "ʃtt"))
  );
}

function writeSound(sound: Sound, next: Sound | undefined, isMain: boolean): string {
  if (sound.isVowel) {
    const mark = isMain ? "ˈ" : "ˌ";
    return sound.isStressed ? mark + sound.sign : sound.sign;
  }
  if (sound.isSoft) return `${sound.sign}ʲ`;
  const isBeforeFront = next?.isVowel === true && (next.sign === "ɛ" || next.sign === "i");
  return sound.sign === "l" && !isBeforeFront ? "ɫ" : sound.sign;
}

/** Returns the signs of a word. It has only Bulgarian letters, small ones. */
export function sayWord(word: string, saying: Saying): string {
  const sounds = cutIntoSounds(word, saying);
  assimilate(sounds, saying.next === undefined ? undefined : firstSound(saying.next));
  matchPlaces(sounds);
  const heard: Sound[] = [];
  for (const [at, sound] of sounds.entries()) {
    if (!isSilent(sound, heard.at(-1), sounds[at + 1])) heard.push(sound);
  }
  const main = heard.findLast(({ isStressed }) => isStressed);
  return heard.map((sound, at) => writeSound(sound, heard[at + 1], sound === main)).join("");
}
