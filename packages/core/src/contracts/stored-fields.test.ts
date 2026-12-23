// What a refusal tells the developer, word for word. That it names the right field for every wrong value is in the tests
// of the place, the edition and the session; here one example of each sentence shows that it states the real rule.
import { describe, expect, it } from "vitest";
import {
  EDITION,
  GOOD_EDITION,
  GOOD_PLACE,
  GOOD_SESSION,
  PLACE,
  SESSION,
} from "./test/stored-samples.ts";
import { findMistakes, putInto } from "./test/wrong-values.ts";

const WRONG_PLACES = [
  ["locator.countingRule", 0, "a whole number from 1 to 9007199254740991"],
  ["locator.around", null, "the words before and after the place"],
  ["locator.around.before", "x".repeat(201), "a text of at most 200 characters"],
  ["locator.progress", 1.01, "a number from 0 to 1"],
  ["locator", 42, "a place, an object with the fields of `Locator`"],
] as const;

const WRONG_EDITIONS = [
  ["bookId", "", "a text that is not empty"],
  ["medium", "video", '"text" or "audio"'],
  ["cover", null, "a picture: its fingerprint and its type"],
  ["cover.mediaType", "jpeg", 'the type of a picture, like "image/jpeg"'],
  ["outline", null, "the counted chapters and the contents"],
  ["outline.chapters", [], "a list of at least one chapter length"],
  ["outline.chapters", [7], "a list of lengths, each with characters and words"],
  ["outline.contents", {}, "a list, empty without contents"],
  ["outline.contents", [7], "a list of entries, each with a title and where it begins"],
  ["outline.contents.0.title", 1, "a text, which may be empty"],
] as const;

const WRONG_SESSIONS = [
  ["id", "", "a text that is not empty"],
  ["version", 0, "the number 1"],
  ["mode", "skim", "one of read, listen, readaloud, linked, gamebook"],
  ["startedAt", 2 ** 53, "a whole number from 0 to 9007199254740991"],
  ["day", "23.12.2025", "a day of the calendar, written YYYY-MM-DD"],
  ["utcOffsetMinutes", 1_440, "a whole number from -1439 to 1439"],
  ["playbackSpeed", 0, "a number above 0, or null when nothing was played"],
] as const;

describe("a refused field", () => {
  it.each([
    ...WRONG_PLACES.map((row) => [...row, PLACE, GOOD_PLACE] as const),
    ...WRONG_EDITIONS.map((row) => [...row, EDITION, GOOD_EDITION] as const),
    ...WRONG_SESSIONS.map((row) => [...row, SESSION, GOOD_SESSION] as const),
  ])("%s that holds %j has to be %s", (path, value, form, kind, good) => {
    const sentences = findMistakes(kind, putInto(good, path, value)).map((one) => one.sentence);
    const field = path.replace(".0.", ".");
    expect(new Set(sentences)).toEqual(
      new Set([`"${field}" has to be ${form}. Correct it where the record is made.`]),
    );
  });
});
