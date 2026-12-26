// The page about all stored data of wave 1 agrees with itself and with the code. The later tasks of the wave copy its
// tables and samples into code; until then it is the only home of most kinds. Its numbers: stored-records-numbers.test.ts.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  COMPANION_NAME,
  DAILY_GOAL,
  EARLIER_GROWTH,
  OPENED_FINDS,
  OUTFIT,
  ROOM_THING,
} from "@app/core/companion";
import { EVENTS } from "@app/core/contracts";
import { NOTE } from "@app/core/notes";
import {
  BOOK,
  EDITION,
  FILE,
  OWN_FONT,
  OWN_PAGE_COLOURS,
  PLAYBACK_SPEED,
  READING_VOICE,
  READING_SETTINGS,
} from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { REWARD } from "@app/core/rewards";
import { BOOK_NUMBER, FACT, OPEN_SESSION, SESSION } from "@app/core/sessions";
import { BOOK_LIST_CHOICE } from "@app/core/sync";
import { SIGNED_IN } from "@app/platform/profile";
import { describe, expect, it } from "vitest";
import { isObject } from "../../scripts/shared/json.ts";
import { UNSHOWN_BOOK } from "../src/features/reader/index.ts";
import { HINT } from "../src/shell/layers/index.ts";
import { ARRIVAL, PERSISTENCE_REQUEST } from "../src/shell/import/index.ts";
import {
  type FieldRow,
  findDifferences,
  readInnerFields,
  readRecordsPage,
  readTableBelow,
} from "./stored-records-page.ts";

const pageFile = new URL("../../docs/adr/001-what-a-reader-keeps.md", import.meta.url);
const page = readFileSync(fileURLToPath(pageFile), "utf8");
const { samples, locatorFields } = readRecordsPage(page);

const namesOf = (fields: readonly FieldRow[]): readonly string[] => fields.map(({ name }) => name);

/** Returns the one sample of a kind. */
function sampleOf(kind: string) {
  const sample = samples.find((one) => one.kind === kind);
  if (sample === undefined) throw new Error(`The page has no sample of "${kind}". Add one.`);
  return sample;
}

const kinds = samples.map(({ kind }) => kind);

describe("the page about all stored data", () => {
  it("has one sample of each kind in its list of records", () => {
    const listed = readTableBelow(page, "The records").map(([kind]) => kind?.[0]);
    expect(kinds.toSorted()).toEqual(listed.toSorted());
  });

  it("lists twenty-eight states and three facts", () => {
    const keptAs = [...page.matchAll(/^\| `(\w+)` \| \**(state|fact)\** \|/gm)];
    const facts = keptAs.filter(([, , form]) => form === "fact").map(([, kind]) => kind);
    expect(page).toContain("Thirty-one kinds: twenty-eight states and three facts.");
    expect(keptAs).toHaveLength(31);
    expect(facts).toEqual(["session", "fact", "bookNumber"]);
  });

  it("says only of kinds in that list what stays when something is deleted", () => {
    const named = readTableBelow(page, "What stays when something is deleted").flatMap(
      ([records = []]) => records,
    );
    expect(named).not.toEqual([]);
    expect(kinds).toEqual(expect.arrayContaining(named));
  });

  it("has a sample of each kind that W1-04 asks for", () => {
    const asked =
      "book edition file place openSession session fact readingSettings look hint swappedPages ownFont ownPageColours";
    expect(kinds).toEqual(expect.arrayContaining(asked.split(" ")));
  });

  it.each(samples)("shows a $kind that fits its table", ({ record, fields }) => {
    expect(record["id"]).toBeTypeOf("string");
    expect(record["version"]).toBe(1);
    expect(fields).not.toEqual([]);
    expect(findDifferences(record, fields)).toEqual([]);
  });

  it.each([
    ["place", "locator"],
    ["openSession", "from"],
    ["openSession", "to"],
    ["session", "from"],
    ["session", "to"],
  ])("shows in %s.%s a place that fits the table of a `Locator`", (kind, field) => {
    const place = sampleOf(kind).record[field];
    expect(isObject(place) && findDifferences(place, locatorFields)).toEqual([]);
  });

  it("calls `at` and every field that ends in `At` a moment", () => {
    const times = samples.flatMap(({ fields }) =>
      fields.filter(({ name }) => /(^a|A)t$/.test(name)),
    );
    expect(new Set(times.map(({ type }) => type))).toEqual(new Set(["moment"]));
  });
});

const CHECKED_KINDS = [
  ...[BOOK, EDITION, FILE, ARRIVAL, PERSISTENCE_REQUEST],
  ...[OPEN_SESSION, SESSION, FACT, PLACE, EARLIER_GROWTH, COMPANION_NAME, UNSHOWN_BOOK, HINT],
  DAILY_GOAL,
  REWARD,
  OPENED_FINDS,
  OUTFIT,
  NOTE,
  ROOM_THING,
  READING_SETTINGS,
  PLAYBACK_SPEED,
  READING_VOICE,
  OWN_FONT,
  OWN_PAGE_COLOURS,
  BOOK_NUMBER,
  BOOK_LIST_CHOICE,
  SIGNED_IN,
];

type Fields = Readonly<Record<string, unknown>>;

/** Checks a sample of the page. Its version stands for the number that the kind got with its storage step. */
function checkSample(kind: (typeof CHECKED_KINDS)[number], sample: Fields) {
  return kind.check({ ...sample, version: kind.version });
}

/** Lists the fields, also those inside an object, for which the italics on the page and the check disagree. */
function findWrongItalics(
  rows: readonly FieldRow[],
  target: Fields,
  isGood: (changed: Fields) => boolean,
): readonly string[] {
  return rows.flatMap(({ name, type, mayBeMissing }) => {
    const { [name]: held, ...others } = target;
    const inner = isObject(held)
      ? findWrongItalics(readInnerFields(type), held, (changed) =>
          isGood({ ...target, [name]: changed }),
        )
      : [];
    return isGood(others) === mayBeMissing ? inner : [name, ...inner];
  });
}

describe("the samples that the code can check already", () => {
  it.each(CHECKED_KINDS)("$name passes the check, and the code has every field", (kind) => {
    const { record, fields } = sampleOf(kind.name);
    expect(checkSample(kind, record)).toMatchObject({ ok: true });
    // The page is a decision of its day: the code may gain optional fields later, but loses none that the page names.
    expect(Object.keys(kind.fields)).toEqual(expect.arrayContaining([...namesOf(fields)]));
  });

  it.each(CHECKED_KINDS)("$name may miss the fields in italics and no other", (kind) => {
    const { record, fields } = sampleOf(kind.name);
    expect(findWrongItalics(fields, record, (changed) => checkSample(kind, changed).ok)).toEqual(
      [],
    );
  });

  it("a `Locator` may miss none of its five fields", () => {
    const { record } = sampleOf("place");
    const locator = isObject(record["locator"]) ? record["locator"] : {};
    const isGood = (changed: Fields): boolean => PLACE.check({ ...record, locator: changed }).ok;
    expect(locatorFields).toHaveLength(5);
    expect(findWrongItalics(locatorFields, locator, isGood)).toEqual([]);
  });

  it("the fact is about an event that exists", () => {
    expect(Object.keys(EVENTS)).toContain(sampleOf("fact").record["what"]);
  });
});

describe("the samples together", () => {
  it("are one reader with one book", () => {
    const { id } = sampleOf("book").record;
    for (const kind of ["edition", "file", "place"]) {
      expect(sampleOf(kind).record["id"], kind).toBe(id);
    }
    expect(sampleOf("edition").record["bookId"]).toBe(id);
    expect(sampleOf("arrival").record["editionId"]).toBe(id);
    expect(sampleOf("session").record["editionId"]).toBe(id);
    expect(sampleOf("session").record["id"]).toBe(sampleOf("openSession").record["id"]);
  });

  // The record of a book may hold only four of the fields, so a sample that shows all seven is the reader's own.
  it("show the reading settings of the reader, with every field", () => {
    const { record, fields } = sampleOf("readingSettings");
    expect(record["id"]).toBe("app");
    expect(Object.keys(record)).toEqual(["id", "version", ...namesOf(fields)]);
  });

  it("make the id of own page colours of the two colours, text first", () => {
    const { id, text, paper } = sampleOf("ownPageColours").record;
    expect(id).toBe(`${String(text)}-${String(paper)}`.replaceAll("#", ""));
  });

  it.each([
    ["session", "startedAt"],
    ["fact", "at"],
  ])("have in a %s the day on which it was for the reader", (kind, moment) => {
    const { [moment]: at, utcOffsetMinutes, day } = sampleOf(kind).record;
    const onTheClock = new Date(Number(at) + Number(utcOffsetMinutes) * 60_000);
    expect(onTheClock.toISOString().slice(0, 10)).toBe(day);
  });
});

describe("what finds a sample that does not fit", () => {
  const row = (name: string, type: string): FieldRow => ({ name, type, mayBeMissing: false });

  it.each([
    ["a field that no table names", { bytes: 1, name: "x" }, 'has "name", which its table'],
    ["a missing field", {}, 'has no "bytes"'],
    ["another type", { bytes: "1" }, 'holds "1" in "bytes", but its table says: whole number'],
  ])("says so for %s", (_what, record, problem) => {
    expect(findDifferences(record, [row("bytes", "whole number, bytes")])).toEqual([
      expect.stringContaining(problem),
    ]);
  });

  it("looks into an object whose type names its fields", () => {
    const series = row("series", "object: `name` text, *`number`* number");
    expect(findDifferences({ series: { name: "Alice" } }, [series])).toEqual([]);
    expect(findDifferences({ series: { title: "Alice" } }, [series])).toEqual([
      'in "series" has "title", which its table does not name',
      'in "series" has no "name", which its table says is always there',
    ]);
  });

  it("says so for a moment in seconds and for an unknown type", () => {
    expect(findDifferences({ at: 1_798_052_700 }, [row("at", "moment")])).toHaveLength(1);
    expect(findDifferences({ at: 1 }, [row("at", "colour")])).toEqual([
      expect.stringContaining("does not know"),
    ]);
  });

  it("stops at a row that it cannot read", () => {
    const table =
      "| Field | Type and unit | Why |\n|---|---|---|\n| bytes | whole number | space |\n";
    expect(() => readRecordsPage(table)).toThrow("cannot be read");
  });
});
