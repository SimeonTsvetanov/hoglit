// Which rows of the table are asked for a text, how a row has to be written, and an example for each word.
import { describe, expect, it } from "vitest";
import { ABBREVIATIONS, abbreviationsFor, type Abbreviations } from "./abbreviations.ts";
import { splitSentences } from "./sentences.ts";

function madeUp(alphabet: Abbreviations["alphabet"]): Abbreviations {
  return { alphabet, neverLast: new Set(), notBeforeNumber: new Set() };
}

describe("abbreviationsFor", () => {
  const table = { en: madeUp("Latin"), de: madeUp("Latin"), bg: madeUp("Cyrillic") };

  it.each([
    ["en", [table.en, table.bg]],
    ["de-AT", [table.de, table.bg]],
    ["DE_at", [table.de, table.bg]],
    ["bg", [table.en, table.de, table.bg]],
    ["xx", [table.en, table.de, table.bg]], // no language has this tag
    [undefined, [table.en, table.de, table.bg]],
  ])("leaves out only other languages in the same alphabet: %s", (language, expected) => {
    // Compared one by one, because made-up languages with the same alphabet are equal for `toEqual`.
    const found = abbreviationsFor(language, table);
    expect(found).toHaveLength(expected.length);
    expect(expected.every((row) => found.includes(row))).toBe(true);
  });
});

it("has each word once, in small letters of its alphabet and without the last point", () => {
  for (const { alphabet, neverLast, notBeforeNumber } of Object.values(ABBREVIATIONS)) {
    const letter = `\\p{Script=${alphabet}}`;
    const written = new RegExp(`^(?:${letter}|[.-])*${letter}$`, "u");
    for (const word of [...neverLast, ...notBeforeNumber]) {
      expect(word).toMatch(written);
      expect(word).toBe(word.toLowerCase());
    }
    expect([...neverLast].filter((word) => notBeforeNumber.has(word))).toEqual([]);
  }
});

/**
 * One sentence each, by language. Behind a word of the first list stands a capital letter that is no number: it would begin
 * a new sentence if the word were missing or in the second list. Behind a word of the second list stands a number: it would
 * begin one if the word were missing. That such a word is not in the first list is seen by the test "have an example each".
 */
const EXAMPLES: Readonly<Record<string, readonly string[]>> = {
  bg: [
    "Живее на ул. „Липа“, до бул. „Роза“, пл. „Извор“ и жк. „Изток“.",
    "Тръгна от гр. Белобряг, мина през с. Бор, обл. Ловеч, и стигна р. Осъм.",
    "Звънни на бл. А, вх. Б, ет. Първи, ап. В.",
    "Дойдоха проф. Станев, доц. Илиев, д-р. Колева, инж. Минчев, арх. Бонев и акад. Петров.",
    "Поканиха г-н. Пенев, г-жа. Пенева и г-ца. Мира в „Св. Петка“.",
    "Четем Хр. Ботев и Ив. Вазов.",
    "Вж. Кестен, срв. Лиса, напр. Мира, т.е. Мирослава, и т.нар. Бодливко.",
    "Чети стр. А, гл. Първа, чл. Втори, кн. Трета, табл. Б и фиг. В.",
    "Тръгна през 1987 г. 3 пъти и пристигна след 10 ч. 15 мин. 20 сек. 5 стотни.",
    "Струва 2 лв. 50 ст. 3 дни в седмицата.",
    "Търси т. 5, бр. 3, ал. 2, на тел. 14, построен ок. 1900 г.",
  ],
  en: [
    "We met Mr. Hill, Mrs. Hill, Ms. Reed, Messrs. Gray and Moss, Mme. Roland and Mlle. Rose.",
    "Dr. Mason, Prof. Stanton and Rev. Moss climbed Mt. Vernon from St. Nicholas Street.",
    "Capt. Hill, Col. Mason, Gen. Moss, Lieut. Reed, Lt. Gray, Maj. Stone and Sgt. Rose left.",
    "Some, e.g. Della, i.e. Mrs. Young, cf. Jim, viz. James, saw Paris vs. London, approx. Easter.",
    "See p. A, pp. B and C, vol. One, vols. Two and Three, ch. Four.",
    "See No. 14, Nos. 15 and 16, chap. 3, fig. 2.",
    "On Jan. 1, Feb. 2, Mar. 3, Apr. 4, Jun. 5 and Jul. 6.",
    "On Aug. 7, Sept. 8, Sep. 9, Oct. 10, Nov. 11 and Dec. 12.",
  ],
};

describe.each(Object.entries(ABBREVIATIONS))("the abbreviations of %s", (language, row) => {
  const examples = EXAMPLES[language] ?? [];

  it("end nothing in their examples", () => {
    for (const example of examples) expect(splitSentences(example, language)).toEqual([example]);
  });

  it("have an example each, before a word or a number as their list asks", () => {
    const text = examples.join(" ").toLowerCase();
    const beforeWord = new Set(text.match(/\p{L}[\p{L}.-]*(?=\. \D)/gu));
    const beforeNumber = new Set(text.match(/\p{L}[\p{L}.-]*(?=\. \d)/gu));
    expect([...row.neverLast].filter((word) => !beforeWord.has(word))).toEqual([]);
    expect([...row.notBeforeNumber].filter((word) => !beforeNumber.has(word))).toEqual([]);
  });
});
