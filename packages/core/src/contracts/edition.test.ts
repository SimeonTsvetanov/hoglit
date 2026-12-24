// How an edition is stored: what each field may hold, what may be missing, and that a refusal names the field.
import type {
  ChapterLength,
  ContentsEntry,
  Edition,
  Outline,
  Recording,
  RecordingChapter,
  RecordingPart,
} from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { EDITION, GOOD_EDITION } from "./test/stored-samples.ts";
import { assertRefused, findMistakes, listWrongValues, putInto } from "./test/wrong-values.ts";

type WrongValuesOf<Fields> = Record<keyof Fields, readonly unknown[]>;

// `satisfies` makes the tables complete: a new field without a wrong value does not compile.
const WRONG_VALUES = [
  ...listWrongValues({
    bookId: [undefined, "", 7],
    medium: [undefined, "video", null],
    format: [undefined, ""],
    cover: [null, "cover.jpg"],
    outline: [null, []],
    recording: [null, []],
  } satisfies WrongValuesOf<Edition>),
  ...listWrongValues(
    {
      fingerprint: [undefined, ""],
      mediaType: [undefined, "jpeg", "text/html", "text/image/png", "image/", "image/png; x=1"],
    } satisfies WrongValuesOf<NonNullable<Edition["cover"]>>,
    "cover.",
  ),
  ...listWrongValues(
    {
      countingRule: [undefined, 0],
      chapters: [undefined, [], "ten"],
      contents: [undefined, {}],
    } satisfies WrongValuesOf<Outline>,
    "outline.",
  ),
  ...listWrongValues(
    {
      characters: [undefined, -1, 0.5],
      words: [undefined, -1],
    } satisfies WrongValuesOf<ChapterLength>,
    "outline.chapters.0.",
  ),
  ...listWrongValues(
    {
      title: [undefined, 1],
      depth: [undefined, -1],
      chapter: [undefined, -1],
      charactersBefore: [undefined, 1.5],
      printedPage: ["", 12, null],
    } satisfies WrongValuesOf<ContentsEntry>,
    "outline.contents.0.",
  ),
];

/** A recording of two files. */
const GOOD_RECORDING = {
  seconds: 12.5,
  chapters: [{ title: "", startsAt: 0 }],
  parts: [
    { from: 128, to: 4_128, mediaType: "audio/mpeg", seconds: 6 },
    { from: 4_128, to: 9_000, mediaType: "audio/mpeg", seconds: 6.5 },
  ],
};
const WRONG_RECORDINGS = [
  ...listWrongValues(
    {
      seconds: [undefined, -1, Number.NaN],
      chapters: [undefined, {}],
      parts: [undefined, []],
    } satisfies WrongValuesOf<Recording>,
    "recording.",
  ),
  ...listWrongValues(
    { title: [undefined, 1], startsAt: [undefined, -1] } satisfies WrongValuesOf<RecordingChapter>,
    "recording.chapters.0.",
  ),
  ...listWrongValues(
    {
      from: [undefined, -1, 0.5],
      to: [undefined, 0],
      mediaType: [undefined, "mp3", "image/png"],
      seconds: [undefined, -1],
    } satisfies WrongValuesOf<RecordingPart>,
    "recording.parts.0.",
  ),
];

describe("a stored edition", () => {
  it("is good as the sample shows it, and with nothing that may be missing", () => {
    const { cover, outline, ...rest } = GOOD_EDITION;
    expect(findMistakes(EDITION, GOOD_EDITION)).toEqual([]);
    expect(findMistakes(EDITION, rest)).toEqual([]);
    expect([cover, outline]).not.toContain(undefined);
  });

  it.each(WRONG_VALUES)(
    "is refused with a sentence that names %s when it holds %j",
    (path, value) => {
      assertRefused(EDITION, putInto(GOOD_EDITION, path, value), path);
    },
  );

  it.each(WRONG_RECORDINGS)(
    "of a recording is refused with a sentence that names %s when it holds %j",
    (path, value) => {
      const good = { ...GOOD_EDITION, medium: "audio", recording: GOOD_RECORDING };
      expect(findMistakes(EDITION, good)).toEqual([]);
      assertRefused(EDITION, putInto(good, path, value), path);
    },
  );

  it("can have chapters and no contents, and an entry without a title", () => {
    const [entry] = GOOD_EDITION.outline.contents;
    for (const contents of [[], [{ ...entry, title: "" }]]) {
      expect(findMistakes(EDITION, putInto(GOOD_EDITION, "outline.contents", contents))).toEqual(
        [],
      );
    }
  });

  it("can have a format that this version of the app has never heard of", () => {
    expect(findMistakes(EDITION, { ...GOOD_EDITION, format: "scroll" })).toEqual([]);
  });
});
