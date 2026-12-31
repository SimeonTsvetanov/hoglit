// From a written sentence to the sounds that the voices say, in two steps: the stress model answers in between.
import type { Lists } from "../lists.ts";
import { sayAlone } from "./alone.ts";
import { cutItems, type Item, type WordItem } from "./items.ts";
import { writeLatin } from "./latin.ts";
import { replaceLookAlikes } from "./look-alikes.ts";
import { sayWord } from "./sounds.ts";
import { askForStresses, type StressQuestion } from "./stress-model.ts";
import { addLesserStresses, endsInSchwa, stressByRules } from "./stress-rules.ts";
import { createWriter } from "./write-out.ts";

/** What a voice says in one go, and how long it is silent afterwards. */
export interface SpokenPart {
  /** In the signs of the voices. */
  readonly sounds: string;
  /** In seconds, at the usual speed. */
  readonly pause: number;
}

/** A text of which only some stresses are still unknown. */
export interface HalfRead {
  readonly questions: readonly StressQuestion[];
  /** Returns the parts. Call it when every question has its answer (`takeStresses`). */
  readonly finish: () => readonly SpokenPart[];
}

/** Prepositions that are said in one go with the next word. */
const JOINED = new Set([
  "в",
  "с",
  "във",
  "със",
  "под",
  "над",
  "пред",
  "след",
  "без",
  "през",
  "из",
  "от",
  "зад",
]);

/** So many letters a part has at least: a voice says two very short sentences better together. */
const SHORTEST = 20;

const PAUSES: Readonly<Partial<Record<string, number>>> = {
  ".": 0.65,
  "?": 0.8,
  "!": 0.8,
  "…": 1.05,
  ",": 0.25,
  ";": 0.4,
  ":": 0.4,
  "—": 0.3,
};
const PAUSE_OF_A_LINE = 0.65;

/** Returns the reader of texts. */
export function createTextReader(lists: Lists): (text: string) => HalfRead {
  const writeOut = createWriter(lists);
  const cut = (text: string): readonly Item[] => {
    const items = cutItems(writeOut(replaceLookAlikes(text.normalize("NFC"))));
    stressByRules(items, lists);
    return items;
  };
  const say = (items: readonly Item[]): string =>
    items
      .map((item, at) => {
        if (item.kind === "word") return sayItem(items, at, item, lists);
        // What the list writes has its stresses marked, so that the model is not asked.
        return item.kind === "latin" ? say(cut(writeLatin(item.text, lists))) : item.text;
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  return (text) => {
    const items = cut(sayAlone(text) ?? text.trim());
    return {
      questions: askForStresses(items, lists),
      finish: () =>
        cutParts(items).map((part) => ({ sounds: say(part), pause: pauseBehind(part) })),
    };
  };
}

function sayItem(items: readonly Item[], at: number, item: WordItem, lists: Lists): string {
  const next = items[at + 2];
  const space = items[at + 1];
  const isJoined =
    (item.vowelCount === 0 || JOINED.has(item.word)) &&
    space?.kind === "sign" &&
    space.text === " " &&
    next?.kind === "word";
  return sayWord(item.word, {
    stresses: addLesserStresses(item, lists),
    next: isJoined ? next.word : undefined,
    endsInSchwa: endsInSchwa(items, at, item, lists),
  });
}

/** A longer part is cut at a breath too, once it is half as long: a listener waits until a whole part is made. */
const LONG = 220;

/** Whether a voice may take a breath here in the middle of a sentence. */
const isBreath = (items: readonly Item[], at: number): boolean => {
  const [item, next] = [items[at], items[at + 1]];
  return (
    item?.kind === "sign" &&
    ",;:—".includes(item.text) &&
    next?.kind === "sign" &&
    next.text === " "
  );
};

/** Whether a part may end here: behind the last sign of a sentence, and behind the quotes that close it. */
function isEnd(items: readonly Item[], at: number): boolean {
  const [item, next] = [items[at], items[at + 1]];
  if (item?.kind !== "sign" || (next?.kind === "sign" && ".!?…".includes(next.text))) return false;
  if (item.text === '"') return at > 0 && isEndSign(items[at - 1]);
  return isEndSign(item) && !(next?.kind === "sign" && next.text === '"');
}

const isEndSign = (item: Item | undefined): boolean =>
  item?.kind === "sign" && ".!?…".includes(item.text);

const lengthOf = (items: readonly Item[]): number =>
  items.reduce((sum, item) => sum + (item.kind === "word" ? item.plain : item.text).length, 0);

function cutParts(items: readonly Item[]): readonly (readonly Item[])[] {
  const parts: (readonly Item[])[] = [];
  let from = 0;
  const isCut = (at: number): boolean => {
    if (at === items.length - 1) return true;
    if (isEnd(items, at)) return lengthOf(items.slice(from, at + 1)) >= SHORTEST;
    if (!isBreath(items, at)) return false;
    return lengthOf(items.slice(from, at + 1)) >= LONG / 2 && lengthOf(items.slice(from)) > LONG;
  };
  for (const at of items.keys()) {
    if (!isCut(at)) continue;
    const part = items.slice(from, at + 1);
    if (part.some(({ kind }) => kind !== "sign")) parts.push(part);
    from = at + 1;
  }
  return parts;
}

function pauseBehind(part: readonly Item[]): number {
  const last = part.findLast((item) => item.kind !== "sign" || !" \"'".includes(item.text));
  return (last?.kind === "sign" ? PAUSES[last.text] : undefined) ?? PAUSE_OF_A_LINE;
}
