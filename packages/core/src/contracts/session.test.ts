// How a session is stored: what each field may hold, and that a refusal names the field.
import type { Session } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { GOOD_SESSION, SESSION } from "./test/stored-samples.ts";
import { assertRefused, findMistakes, listWrongValues, putInto } from "./test/wrong-values.ts";

const NO_COUNT = [undefined, -1, 0.5, "60"];

// `satisfies` makes the table complete: a new field without a wrong value does not compile.
const WRONG_VALUES = listWrongValues({
  editionId: [undefined, ""],
  mode: [undefined, "skim", null],
  startedAt: [undefined, -1, "2025-12-23T10:00:00Z"],
  endedAt: [undefined, -1, 0.5],
  day: [undefined, "23.12.2025", "2025-02-29", "2025-12-23T10:00"],
  timeZone: [undefined, ""],
  utcOffsetMinutes: [undefined, 1_440, -1_440, 0.5],
  activeSeconds: NO_COUNT,
  idleSeconds: NO_COUNT,
  from: [undefined, null, "chapter 3"],
  to: [undefined, null, 4],
  words: NO_COUNT,
  wordSeconds: NO_COUNT,
  audioSeconds: NO_COUNT,
  playbackSpeed: [undefined, 0, -1, "1.5"],
  appVersion: [undefined, ""],
  continues: ["", null],
} satisfies Record<keyof Session, readonly unknown[]>);

describe("a stored session", () => {
  it("is good as the sample shows it, and without `continues`", () => {
    expect(findMistakes(SESSION, GOOD_SESSION)).toEqual([]);
    expect(findMistakes(SESSION, putInto(GOOD_SESSION, "continues", undefined))).toEqual([]);
  });

  it.each(WRONG_VALUES)(
    "is refused with a sentence that names %s when it holds %j",
    (path, value) => {
      assertRefused(SESSION, putInto(GOOD_SESSION, path, value), path);
    },
  );

  it("names the place that is wrong, not only the field inside it", () => {
    assertRefused(SESSION, putInto(GOOD_SESSION, "to.chapter", -1), "to.chapter");
  });

  it.each([
    ["listening at one and a half", { mode: "listen", audioSeconds: 1_800, playbackSpeed: 1.5 }],
    ["one that ended before it began, because the clock was set back", { endedAt: 0 }],
    ["one on a leap day", { day: "2028-02-29" }],
    ["one half an hour off the full hours", { timeZone: "Asia/Kolkata", utcOffsetMinutes: 330 }],
    ["one west of Greenwich", { timeZone: "America/New_York", utcOffsetMinutes: -300 }],
  ])("can be %s", (_what, fields) => {
    expect(findMistakes(SESSION, { ...GOOD_SESSION, ...fields })).toEqual([]);
  });
});
