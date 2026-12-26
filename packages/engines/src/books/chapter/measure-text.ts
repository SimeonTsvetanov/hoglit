// Counts the text of a chapter while it is written, so that what is counted is what is written, and finds the letter where
// each element begins.
import type { TextPoint } from "@app/core/contracts";
import { countCharacters, countWords } from "@app/core/text";
import { findFirstCharacter } from "./html-tree.ts";
import type { LinkGoal } from "./link-names.ts";

/** What a chapter measures. */
export interface TextMeasures {
  readonly characters: number;
  readonly words: number;
  /**
   * By the id of an element, how many characters stand before the first letter in it or behind it. The gap in front of that
   * letter is passed over, so that a heading and the mark of a printed page above it are at one point. The beginning of the
   * chapter has the empty id.
   */
  readonly charactersBefore: ReadonlyMap<string, number>;
}

/** Follows a chapter from its beginning to its end. */
export interface TextMeter {
  /** Tells that an element with this id begins. When two have the same one, the first counts, as in a browser. */
  readonly begin: (id: string) => void;
  /** Tells that the next letter belongs to another word, although no gap is written. */
  readonly breakWord: () => void;
  readonly add: (text: string) => void;
  readonly finish: () => TextMeasures;
}

/** Creates a meter that has seen nothing yet. */
export function createTextMeter(): TextMeter {
  let characters = 0;
  /** The pieces of the text, and a line break where a word ends without a gap. */
  const texts: string[] = [];
  const charactersBefore = new Map([["", 0]]);
  /** The ids whose first letter has not come yet. */
  let waiting: string[] = [];
  const settle = (count: number): void => {
    for (const id of waiting) if (!charactersBefore.has(id)) charactersBefore.set(id, count);
    waiting = [];
  };
  return {
    begin: (id) => {
      waiting.push(id);
    },
    breakWord: () => {
      texts.push("\n");
    },
    add: (text) => {
      const letter = findFirstCharacter(text);
      if (letter !== -1) settle(characters + countCharacters(text.slice(0, letter)));
      characters += countCharacters(text);
      texts.push(text);
    },
    finish: () => {
      settle(characters);
      return { characters, words: countWords(texts.join("")), charactersBefore };
    },
  };
}

/** Returns the letter to which a link leads. Without such an element it is the beginning, where a browser goes too. */
export function pointAt(
  { chapter, id }: LinkGoal,
  { charactersBefore }: Pick<TextMeasures, "charactersBefore">,
): TextPoint {
  return { chapter, charactersBefore: charactersBefore.get(id) ?? 0 };
}
