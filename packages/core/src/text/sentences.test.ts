// Where a sentence ends. In the tables a "|" marks the ends that have to be found.
import { countedText, splitSentences } from "@app/core/text";
import { MARKED_TEXTS } from "@app/samples";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findSentenceErrors } from "./test/sentence-errors.ts";

function expectSentences(marked: string, language?: string): void {
  const parts = marked.split("|");
  expect(splitSentences(parts.join(""), language)).toEqual(parts);
}

describe("the end of a sentence", () => {
  it.each([
    ["each mark", "Тук е. |Кой? |Аз! |Мълчи… |Ела."],
    ["several marks", "Защо ли?.. |Не знам?! |Добре... |Ела."],
    ["the quotation mark that closes there", "„Ела!“ |“No.” |«Да.» |'So.' |\"So.\" |End."],
    [
      "a mark that closes behind a space",
      "“He said, ‘Go.’\u00a0” |Then he left. |« Oui. » |Il partit. |(“No.” ) |So.",
    ],
    ["several marks that close behind a space", "(“‘No.’ ”) |So. |‘“‘No.’ ” ’ |So."],
    ["a mark that closes between a space and a dash", "“‘Go.’ ”|—Then he left. |“‘No.’ ”|--So."],
    ["no mark that opens behind a space", "Er ging. |»Komm!« |Er blieb. |”Kom!” |’Twas late."],
    ["the bracket that closes there", "(Nobody knew.) |He left. |(He came back.)"],
    [
      "an end inside quotation marks",
      "Mira painted: “Careful! |A hedgehog is asleep here.” |He laughed.",
    ],
    ["a number as the first word", "It was over. |1987 was a good year."],
    ["a number as the last word", "Преди това бяха 312. |Защо?"],
    ["an abbreviation at the end", "We begin at 6 p.m. |See you. |Мляко, хляб и т.н. |Ела."],
    ["the pronoun I", "So do I. |He left."],
    ["a letter of two units", "It is so. |𝐀nd so on."],
    ["a numbered item behind a sentence", "Как? |2. Не палете. |— 3. Помолете. |Ела."],
    ["signs without a letter", "Yes. ... |No. … |So. * * *"],
    ["any gap", "Yes.\n\n   |No.\u00a0|So."],
    ["a gap with characters without width", "Yes.\u200b |No. \u2060 |So.\ufeff |\ufeffWhy?"],
    ["a word with an apostrophe", "I CAN’T. |LET ME GO. |I WON'T. |GO. |SO I’M. |HE LEFT."],
    ["a gap in front", "  \n Yes. |No."],
  ])("is found: %s", (_what, marked) => {
    expectSentences(marked, "bg");
    expectSentences(marked, "en");
  });

  it.each([
    ["words that go on in small letters", "“Why?” asked Della… and left."],
    ["a colon, a semicolon, a comma, a dash", "She said: “Go, Jim; Della — Mira – and I.”"],
    ["points inside a number", "На 12.10.2025 тежи 1.87 кг."],
    ["marks without a gap", "Виж www.example.com.Край…Да!Не?-Ела.\u200bДа.\ufeffНе"],
    ["marks in front of the first word", "… Да"],
    ["marks behind the last word", "Да. —"],
    ["the number of an item", "1. Не палете листата"],
    ["a longer number of an item", "12.10.2025. Не палете листата"],
    ["a Roman number of an item", "XIV. The Street"],
    ["a longer Roman number of an item", "XLIII. The Street"],
    ["a Roman number of an item above 89", "XCI. The Street"],
  ])("is not: %s", (_what, sentence) => {
    expectSentences(sentence);
  });

  it("is that of the paragraph when there is no other", () => {
    expectSentences("Писмо от музея");
    expectSentences(" \u00ad— … ");
    expect(splitSentences("")).toEqual([]);
  });
});

describe("the point of an abbreviation", () => {
  it.each([
    ["Той живее на ул. „Липа“ № 14, гр. Белобряг, бл. 7, вх. Б."],
    ["Проф. Станев и д-р. Илиева, т.е. Мира, видяха напр. Лиса."],
    ["Започваме в 10 ч. сутринта, а не в 10 ч. 15 мин. или 11 ч."],
    ["Г-н Д. Колев, А. Б. Станев и Ж.-П. Сартр."],
    ["П.П. Таралежът се казва Кестен."],
    ["Г-н Й. Йовков чака Й.-Й. Русо.".normalize("NFD")],
    ["Ж. Д’А. Русо, П.О'Б. Хил и книгата на Ж. д’А. Колев."],
    ["Виж т. II, стр. 5, ч. V и бр. X."],
  ])("ends nothing in Bulgarian: %s", (sentence) => {
    expectSentences(sentence, "bg");
  });

  it.each([
    ["Mr. Hill, Mrs. Hill and Dr. Mason met Prof. A. B. Stanton."],
    ["J. K. Rowling and J.R.R. Tolkien, i.e. Joanne and John."],
    ["No. 14, St. Nicholas Street, Oct. 20, see p. 48 or vol. II."],
    ["Mira said, -Mr. Hill is here."],
    ["W. D’A. Thompson, J.O'B. Hill and the book of G. d’A. Reed."],
    ["See Chap. IV, No. XLIII and Chap. XC for the rest."],
  ])("ends nothing in English: %s", (sentence) => {
    expectSentences(sentence, "en");
  });

  it.each([
    ["when no number follows", "Започваме в 18 ч. |Мира чака. |Беше 1987 г. |Лято."],
    ["when it is an ordinary word", "“No. |I will not.” |So it was. |Poor chap. |He left."],
    ["when it is an ordinary Bulgarian word", "— Ок. |Тръгвам. |Това е важен ген. |Ела."],
    [
      "when only the first letter is that of a number",
      "“No. |C’mon! |No. |V’la! |No. |V'la! |No. |Vic left.”",
    ],
    ["when a word looks like a number", "NO. |DID HE? |NO. |MIX IT."],
    ["when a quotation mark closes behind it", "It is called “St.” |He nodded."],
    ["when another mark stands there", "Коя ул.? |Тази."],
  ])("ends a sentence %s", (_when, marked) => {
    expectSentences(marked);
  });

  it("is known whatever language the book names", () => {
    const sentence = "Mr. Hill живее на ул. „Липа“ при проф. Станев.";
    // No language has the tag "xx". "constructor" is a name that every object knows, also a table without such a row.
    for (const language of ["bg", "bg-BG", "EN_us", "xx", "constructor", "", undefined]) {
      expectSentences(sentence, language);
    }
  });
});

describe("the dash of a dialogue", () => {
  it.each([
    ["begins the next sentence", "— Заспа — каза дядо ѝ. |— Ела, да не го будим."],
    ["begins the answer", "– Кой е? |– Аз съм."],
    ["ends nothing before small letters", "— За мен е! — извика Мира и изтича в кухнята."],
    ["may be a hyphen", "- Защо? |- Защото е късно. |-Ела!"],
    ["needs no gap in front when it is long", "Кой е там?|—Аз! |—Why, Jim.”|—“So?|--Go!”"],
  ])("%s", (_what, marked) => {
    expectSentences(marked, "bg");
  });
});

describe("a language we do not know", () => {
  it.each([
    ["ru", "Он ушёл. |Почему? |Не знаю."],
    ["de", "„Komm!“ |Er ging. |Dr. Hill blieb."],
    ["ar", "أين هو؟ |هنا. |نعم."],
    ["hi", "वह गया। |क्यों?"],
    ["zh", "他走了。|为什么？|「不知道。」|好。"],
  ])("is split as well: %s", (language, marked) => {
    expectSentences(marked, language);
  });
});

// Not what we want, but what the rule gives. A better rule changes a row here, and "Known" in README.md with it.
describe("a known error", () => {
  it.each([
    ["a name behind an abbreviation that can end a sentence", "През 1987 г. |България беше друга."],
    ["a name behind an abbreviation with a gap inside", "Един от тях, т. е. |Мира, i. e. |John."],
    ["the text of a heading behind its number", "Глава 1. |В музея"],
    ["the Roman number I", "Виж т. |I, стр. 5."],
    [
      "a stop with a footnote behind it, which is not found",
      "It was cold.[1] He left.¹ She did not.",
    ],
  ])("is %s", (_what, marked) => {
    expectSentences(marked);
  });
});

// The numbers of the card. When one of them changes, change README.md too. A new error has to be worth it.
describe("the marked texts", () => {
  it("are split with these errors", () => {
    expect(
      Object.fromEntries(MARKED_TEXTS.map((name) => [name, findSentenceErrors(name)])),
    ).toEqual({
      "magi-marked": {
        sentences: 152,
        missed: ["t and unassuming D. |But whenever"],
        falseEnds: [" ‘Merry Christmas!’ |Jim, and let"],
      },
      "museum-letter": { sentences: 55, missed: [], falseEnds: ["“It is… |I think so,”"] },
      "chestnut-yard-2": { sentences: 52, missed: [], falseEnds: [] },
    });
  });
});

/** Texts made of the pieces that the rule looks at, in any order, so that most of them are nonsense. */
const anyParagraph = fc
  .array(
    fc.oneof(
      fc.constantFrom("Mr", "ул", "т.е", "ч", "No", "J", "I", "Да", "а", "1", "XIV", "𝐀", "\u0301"),
      fc.constantFrom(".", "…", "?", "!", "。", "—", "-", "“", "”", "'", "(", ")", "😀"),
      fc.constantFrom(" ", " ", "\n", "\u00a0", "\u200b", "\ufeff", "\u00ad", "\u00ad"),
      fc.string({ unit: "binary", maxLength: 3 }),
    ),
    { maxLength: 30 },
  )
  .map((pieces) => pieces.join(""));
const anyLanguage = fc.constantFrom("bg", "en", "xx", undefined);

// When one of these fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })`
// runs that case again; copy the text it ends with into a table above.
describe("the sentences of any text", () => {
  it("are the text again when they are joined, and each has something to read", async () => {
    await fc.assert(
      fc.property(anyParagraph, anyLanguage, (paragraph, language) => {
        const parts = splitSentences(paragraph, language);
        expect(parts.join("")).toBe(paragraph);
        if (parts.length > 1) for (const part of parts) expect(part).toMatch(/[\p{L}\p{N}]/u);
        for (const part of parts.slice(1)) expect(part).not.toMatch(/^[\p{White_Space}\u00ad]/u);
      }),
      { numRuns: 1000 },
    );
  });

  it("are the same with and without soft hyphens", async () => {
    await fc.assert(
      fc.property(anyParagraph, anyLanguage, (paragraph, language) => {
        const withHyphens = splitSentences(paragraph, language).map(countedText);
        const without = splitSentences(countedText(paragraph), language);
        // A paragraph of nothing but soft hyphens is one part, and without them it is no text at all.
        expect(withHyphens.filter((part) => part !== "")).toEqual(without);
      }),
      { numRuns: 1000 },
    );
  });
});

// A chapter of 233,000 characters takes 10 to 25 ms. A pattern that looks at a character again and again takes minutes for
// these, so the time limit of a test is enough to notice it.
describe("a hostile text", () => {
  it.each([
    ["quotation marks", "“", 1],
    ["points", ".", 1],
    ["points and gaps", ". ", 1],
    ["gaps", " ", 1],
    ["brackets", "(", 1],
    ["exclamations", "! ", 1],
    ["items", "1. ", 1],
    ["initials behind many brackets", "J. ", 200_000],
    ["abbreviations", "ул. ", 1],
    ["letters", "а", 1],
    ["characters without width", "\u200b", 1],
    ["exclamations and marks that close behind a space", "! ”", 1],
    ["marks that close behind a space", " ”", 1],
    ["soft hyphens", "\u00ad", 1],
  ])("takes no longer than any other: %s", (_what, piece, brackets) => {
    const text = `${"(".repeat(brackets)}${piece.repeat(200_000)}`;
    for (const paragraph of [text, `А.${text}Б`]) {
      expect(splitSentences(paragraph).join("") === paragraph).toBe(true);
    }
  });
});
