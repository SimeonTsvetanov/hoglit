// The promises that hold for every stored place, edition and session, whatever is in them. fast-check makes them up.
import type {
  ChapterLength,
  ContentsEntry,
  Edition,
  Locator,
  Outline,
  Recording,
  RecordingChapter,
  RecordingPart,
  Session,
} from "@app/core/contracts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  EDITION,
  GOOD_EDITION,
  GOOD_PLACE,
  GOOD_SESSION,
  PLACE,
  SESSION,
} from "./test/stored-samples.ts";
import { withUnknownFields } from "./test/unknown-fields.ts";
import { findMistakes, putInto } from "./test/wrong-values.ts";

/** One maker of values for each field, so that a new field cannot be forgotten here. */
type MakersOf<Fields> = Record<keyof Fields, fc.Arbitrary<unknown>>;

const text = fc.string({ minLength: 1 });
const count = fc.nat();
const maybe = (value: fc.Arbitrary<unknown>): fc.Arbitrary<unknown> =>
  fc.option(value, { nil: undefined });

/** Any day that every month has. Which others are refused is in session.test.ts. */
const anyDay = fc
  .record({
    year: fc.integer({ min: 1970, max: 9999 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 28 }),
  })
  .map(({ year, month, day }) =>
    [year, month, day].map((part) => String(part).padStart(2, "0")).join("-"),
  );

const anyLocator = withUnknownFields({
  chapter: count,
  charactersBefore: count,
  countingRule: fc.integer({ min: 1 }),
  around: withUnknownFields({ before: fc.string(), after: fc.string() }),
  progress: fc.double({ min: 0, max: 1, noNaN: true }),
  secondsBefore: maybe(count),
} satisfies MakersOf<Locator>);

const anyOutline = withUnknownFields({
  countingRule: fc.integer({ min: 1 }),
  chapters: fc.array(
    withUnknownFields({ characters: count, words: count } satisfies MakersOf<ChapterLength>),
    { minLength: 1 },
  ),
  contents: fc.array(
    withUnknownFields({
      title: fc.string(),
      depth: count,
      chapter: count,
      charactersBefore: count,
      printedPage: maybe(text),
    } satisfies MakersOf<ContentsEntry>),
  ),
} satisfies MakersOf<Outline>);

const seconds = fc.double({ min: 0, noNaN: true, noDefaultInfinity: true });

const anyRecording = withUnknownFields({
  seconds,
  chapters: fc.array(
    withUnknownFields({
      title: fc.string(),
      startsAt: seconds,
    } satisfies MakersOf<RecordingChapter>),
  ),
  parts: fc.array(
    withUnknownFields({
      from: count,
      to: fc.integer({ min: 1 }),
      mediaType: fc.constantFrom("audio/mpeg", "audio/mp4", "audio/x-wav"),
      seconds,
    } satisfies MakersOf<RecordingPart>),
    { minLength: 1 },
  ),
} satisfies MakersOf<Recording>);

const anyEdition = {
  bookId: text,
  medium: fc.constantFrom("text", "audio"),
  format: text,
  cover: maybe(
    withUnknownFields({
      fingerprint: text,
      mediaType: fc.constantFrom(
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/svg+xml",
        "image/vnd.microsoft.icon",
      ),
    }),
  ),
  outline: maybe(anyOutline),
  recording: maybe(anyRecording),
} satisfies MakersOf<Edition>;

const anySession = {
  editionId: text,
  mode: fc.constantFrom("read", "listen", "readaloud", "linked", "gamebook"),
  startedAt: count,
  endedAt: count,
  day: anyDay,
  timeZone: text,
  utcOffsetMinutes: fc.integer({ min: -1_439, max: 1_439 }),
  activeSeconds: count,
  idleSeconds: count,
  from: anyLocator,
  to: anyLocator,
  words: count,
  wordSeconds: count,
  audioSeconds: count,
  playbackSpeed: fc.option(
    fc.double({ min: 0, minExcluded: true, noNaN: true, noDefaultInfinity: true }),
  ),
  appVersion: text,
  continues: maybe(text),
} satisfies MakersOf<Session>;

const FORMS = [
  { name: "place", kind: PLACE, makers: { locator: anyLocator }, good: GOOD_PLACE },
  { name: "edition", kind: EDITION, makers: anyEdition, good: GOOD_EDITION },
  { name: "session", kind: SESSION, makers: anySession, good: GOOD_SESSION },
];

/** Lists the path to every field of a record, also those inside objects and lists. */
function listPaths(value: unknown, path: readonly string[] = []): readonly string[] {
  if (typeof value !== "object" || value === null) return [path.join(".")];
  const inside = Object.entries(value).flatMap(([name, held]) => listPaths(held, [...path, name]));
  return path.length === 0 ? inside : [path.join("."), ...inside];
}

// When one of these fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })`
// runs that case again; copy the record it ends with into the test of its own file.
describe.each(FORMS)("any stored $name", ({ kind, makers, good }) => {
  const anyRecord = withUnknownFields({ id: text, version: fc.constant(1), ...makers });

  it("comes back as the same object, with every unknown field at every depth", async () => {
    await fc.assert(
      fc.property(anyRecord, (written) => {
        // The text is what a storage holds. It is compared, not `written`, because JSON writes -0 as 0.
        const json = JSON.stringify(written);
        const raw: unknown = JSON.parse(json);
        expect(findMistakes(kind, raw)).toEqual([]);
        const checked = kind.check(raw);
        expect(checked.ok && checked.value).toBe(raw);
        expect(JSON.stringify(raw)).toBe(json);
      }),
    );
  });

  it("is never refused without the name of the field, whatever one of them holds", async () => {
    await fc.assert(
      fc.property(fc.constantFrom(...listPaths(good)), fc.anything(), (path, value) => {
        for (const { field, sentence } of findMistakes(kind, putInto(good, path, value))) {
          expect(sentence.startsWith(`"${field}" has to be `)).toBe(true);
        }
      }),
      { numRuns: 500 },
    );
  });
});
