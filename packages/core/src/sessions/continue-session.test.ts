// What counts as reading, as tables: what the reader did and when, and what is stored of it. Its words are in
// words-read.test.ts, the rules for all input in continue-session.property.test.ts.
import { describe, expect, it } from "vitest";
import {
  continueSession,
  endSession,
  OPEN_SESSION,
  SESSION,
  startAnew,
  toRecord,
} from "@app/core/sessions";
import {
  CHECK,
  countIds,
  HIDE,
  jumpTo,
  LATE_EVENING,
  minutesLater,
  openBook,
  placeAt,
  readStory,
  type StoryLine,
  TOUCH,
  turnTo,
} from "./test/made-up-sessions.ts";

/** The evening of the story, long before midnight. */
const evening = (minutes: number) => minutesLater(minutes - 180);

/** Returns the active and the idle seconds of every part. */
const secondsOf = (stored: ReturnType<typeof readStory>) =>
  stored.map(({ fields }) => [fields.activeSeconds, fields.idleSeconds]);

describe("the time that counts", () => {
  it.each<[string, readonly StoryLine[], minutes: number, active: number, idle: number]>([
    ["a book that was opened and closed at once", [], 0, 0, 0],
    ["three seconds of a wrong book", [], 0.05, 3, 0],
    ["a millisecond less than 5 minutes after opening it", [], 5 - 1 / 60_000, 299, 0],
    ["5 minutes after opening it", [], 5, 300, 0],
    ["a second more, which does not count", [], 5 + 1 / 60, 300, 1],
    ["an hour without a touch", [], 60, 300, 3_300],
    ["a touch after 4 minutes, then nothing", [[evening(4), TOUCH]], 60, 540, 3_060],
    [
      "a touch after 20 minutes: the wait before it stays idle",
      [[evening(20), TOUCH]],
      21,
      360,
      900,
    ],
    ["a turned page, which is a touch", [[evening(4), turnTo(0, 100)]], 9, 540, 0],
    ["a jump, which is one too", [[evening(4), jumpTo(1, 0)]], 9, 540, 0],
    ["a jump to the page that is open already", [[evening(4), jumpTo(0, 0)]], 9, 540, 0],
    ["a look at the clock, which is none", [[evening(4), CHECK]], 9, 300, 240],
    ["a page that was hidden after a minute", [[evening(1), HIDE]], 4, 60, 180],
    [
      "one that came back",
      [
        [evening(1), HIDE],
        [evening(31), TOUCH],
      ],
      32,
      120,
      1_800,
    ],
  ])("of %s", (_what, story, closed, active, idle) => {
    const stored = readStory(evening(0), story, evening(closed));
    expect(secondsOf(stored)).toEqual([[active, idle]]);
  });
});

describe("midnight", () => {
  it("cuts 23:58 to 00:03 into two sessions", () => {
    const stored = readStory(minutesLater(0), [[minutesLater(1), TOUCH]], minutesLater(5));
    expect(stored).toMatchObject([
      {
        id: "s1",
        fields: { day: "2026-12-23", activeSeconds: 120, endedAt: LATE_EVENING + 120_000 },
      },
      {
        id: "s2",
        fields: {
          day: "2026-12-24",
          activeSeconds: 180,
          startedAt: LATE_EVENING + 120_000,
          continues: "s1",
        },
      },
    ]);
    expect(stored[0]?.fields).not.toHaveProperty("continues");
  });

  it("leaves the words on the day on which their page was turned, and begins the next part there", () => {
    const story = [
      [minutesLater(1), turnTo(0, 500)],
      [minutesLater(4), turnTo(1, 0)],
    ] as const;
    expect(readStory(minutesLater(0), story, minutesLater(5))).toMatchObject([
      { fields: { words: 100, wordSeconds: 60, from: placeAt(0, 0), to: placeAt(0, 500) } },
      { fields: { words: 100, wordSeconds: 180, from: placeAt(0, 500), to: placeAt(1, 0) } },
    ]);
  });

  it("counts the words of a page that was open over midnight, with their time, on the day it was turned", () => {
    const story = [[minutesLater(2 + 1 / 60), turnTo(1, 0)]] as const;
    expect(readStory(minutesLater(0), story, minutesLater(3))).toMatchObject([
      { fields: { words: 0, wordSeconds: 0 } },
      { fields: { words: 200, wordSeconds: 121, activeSeconds: 60 } },
    ]);
  });

  it("takes nothing from a page that was left for a footnote before it and opened again after it", () => {
    const story = [
      [minutesLater(1.9), jumpTo(2, 49_000)],
      [minutesLater(2.1), jumpTo(0, 0)],
      [minutesLater(2.12), turnTo(0, 500)],
    ] as const;
    const stored = readStory(minutesLater(0), story, minutesLater(3));
    expect(stored.map(({ fields }) => fields.words)).toEqual([0, 100]);
  });

  it("loses no words of a page that was turned at that very moment, before the book lay open for days", () => {
    const story = [
      [minutesLater(2), turnTo(1, 0)],
      [minutesLater(2), HIDE],
    ] as const;
    const stored = readStory(minutesLater(0), story, minutesLater(3 * 24 * 60));
    expect(stored.map(({ fields }) => fields.words)).toEqual([0, 200, 0]);
  });

  it.each([
    ["nobody looks at the clock", 0],
    ["the clock is looked at every half hour", 30],
  ])("makes no session for each day that a book lay open, when %s", (_when, everyMinutes) => {
    const eightDaysLater = 8 * 24 * 60;
    const checks = Array.from(
      { length: everyMinutes === 0 ? 0 : eightDaysLater / everyMinutes },
      (_, i): StoryLine => [minutesLater(i * everyMinutes), CHECK],
    );
    const stored = readStory(minutesLater(0), checks, minutesLater(eightDaysLater));
    expect(stored.map(({ id, fields }) => [id, fields.continues, fields.day])).toEqual([
      ["s1", undefined, "2026-12-23"],
      ["s2", "s1", "2026-12-24"], // the last 3 of the 5 minutes
      ["s3", "s2", "2026-12-31"],
    ]);
    expect(secondsOf(stored)).toEqual([
      [120, 0],
      [180, (24 * 60 - 3) * 60],
      [0, (24 * 60 - 2) * 60], // to 23:58 again
    ]);
  });
});

describe("a clock that is wrong", () => {
  it("adds nothing when it was set back an hour, and the last touch still counts for 5 minutes", () => {
    const story = [
      [evening(2), CHECK],
      [evening(-58), CHECK], // 2 minutes were counted, 3 are left
    ] as const;
    const [stored] = readStory(evening(0), story, evening(10));
    expect(stored?.fields).toMatchObject({ activeSeconds: 300, idleSeconds: 65 * 60 });
  });

  it("gives no negative time when the end lies before the start", () => {
    const stored = readStory(evening(0), [], evening(-60));
    expect(secondsOf(stored)).toEqual([[0, 0]]);
    expect(stored[0]?.fields.endedAt).toBeLessThan(stored[0]?.fields.startedAt ?? 0);
    expect(SESSION.check({ ...stored[0]?.fields, id: "s1", version: SESSION.version }).ok).toBe(
      true,
    );
  });

  it("keeps the day when it was set back before midnight", () => {
    const stored = readStory(minutesLater(3), [[minutesLater(-5), TOUCH]], minutesLater(5));
    expect(stored.map(({ fields }) => fields.day)).toEqual(["2026-12-24"]);
  });

  it("counts at most 5 minutes when it was set forward by ten years", () => {
    const tenYears = 10 * 365 * 24 * 60;
    const stored = readStory(evening(0), [], evening(tenYears));
    expect(stored.reduce((sum, { fields }) => sum + fields.activeSeconds, 0)).toBe(300);
    expect(stored.map(({ fields }) => fields.day)).toEqual(["2026-12-23", "2036-12-20"]);
  });
});

it("a clock that was days ahead for a moment leaves the rest of the session on that day", () => {
  const threeDays = 3 * 24 * 60;
  const story = [
    [evening(1), TOUCH],
    [evening(threeDays), TOUCH],
    [evening(2), TOUCH],
  ] as const;
  const stored = readStory(evening(0), story, evening(3));
  expect(stored.map(({ fields }) => fields.day)).toEqual(["2026-12-23", "2026-12-26"]);
});

describe("a new time zone while a book is open", () => {
  const onArrival = (zone: "Europe/London" | "Asia/Tokyo") =>
    readStory(
      minutesLater(-3),
      [
        [minutesLater(-1), TOUCH],
        [minutesLater(0, zone), TOUCH],
      ],
      minutesLater(1, zone),
    ).map(({ fields }) => [fields.day, fields.timeZone, fields.activeSeconds]);

  it("keeps the day, the zone and the session when it is still the same day there", () => {
    expect(onArrival("Europe/London")).toEqual([["2026-12-23", "Europe/Sofia", 240]]);
  });

  it("keeps what was read on its old day when it is the next day already", () => {
    expect(onArrival("Asia/Tokyo")).toEqual([
      ["2026-12-23", "Europe/Sofia", 120],
      ["2026-12-24", "Asia/Tokyo", 120],
    ]);
  });
});

it("a part after a flight begins where the last one was counted, not at a midnight that was hours before", () => {
  const story = [
    [minutesLater(-179), HIDE],
    [minutesLater(-10), CHECK],
  ] as const;
  const [first, second] = readStory(minutesLater(-180), story, minutesLater(0, "Asia/Tokyo"));
  expect(first?.fields.endedAt).toBe(minutesLater(-10).at);
  expect(second?.fields.startedAt).toBe(first?.fields.endedAt);
});

it("a flight into the next day and a clock set back begin the next part now, not in the future", () => {
  const opened = minutesLater(0, "America/New_York");
  const now = minutesLater(-60, "Asia/Tokyo");
  expect(readStory(opened, [], now)).toMatchObject([
    { fields: { activeSeconds: 0 } },
    { fields: { day: "2026-12-24", startedAt: now.at, activeSeconds: 0 } },
  ]);
});

it("the end of summer time in the middle of a session moves neither its day nor its time", () => {
  // On 2026-10-25 the clocks in Sofia went from 4:00 back to 3:00. The book was opened at 3:58, and closed at 3:03.
  const beforeChange = { at: 1_792_889_880_000, timeZone: "Europe/Sofia", utcOffsetMinutes: 180 };
  const afterChange = { ...beforeChange, at: beforeChange.at + 5 * 60_000, utcOffsetMinutes: 120 };
  expect(readStory(beforeChange, [], afterChange)).toMatchObject([
    { fields: { day: "2026-10-25", utcOffsetMinutes: 180, activeSeconds: 300, idleSeconds: 0 } },
  ]);
});

describe("what is stored of a session", () => {
  it("has the same form while it goes on and when it has ended", () => {
    const { id, fields } = toRecord(openBook(evening(0)));
    expect(OPEN_SESSION.check({ ...fields, id, version: OPEN_SESSION.version }).ok).toBe(true);
    expect(SESSION.check({ ...fields, id, version: SESSION.version }).ok).toBe(true);
  });

  it("after a crash ends where it was last saved, whatever happened later", () => {
    const seen = { seen: TOUCH, makeId: () => "s2" };
    const { running } = continueSession(openBook(evening(0)), { ...seen, now: evening(0.5) });
    const saved = toRecord(running);
    continueSession(running, { ...seen, now: evening(1) });
    expect(saved).toEqual(toRecord(running));
    expect(saved.fields).toMatchObject({ activeSeconds: 30, endedAt: evening(0.5).at });
  });

  it("has the same id when it is ended twice; only a part after midnight has not", () => {
    const makeId = countIds();
    const idsAt = (session: ReturnType<typeof openBook>, now: ReturnType<typeof evening>) =>
      endSession(session, { now, makeId }).map(({ id }) => id);
    const early = openBook(evening(0));
    expect([idsAt(early, evening(1)), idsAt(early, evening(2))]).toEqual([["s1"], ["s1"]]);
    // So whoever stores the parts does it only while the open session is still there.
    const late = openBook(minutesLater(0));
    expect([idsAt(late, minutesLater(3)), idsAt(late, minutesLater(3))]).toEqual([
      ["s1", "s2"],
      ["s1", "s3"],
    ]);
  });
});

describe("a session begun anew, because its history was deleted", () => {
  const read = continueSession(openBook(evening(0)), {
    seen: turnTo(0, 100),
    now: evening(3),
    makeId: countIds(),
  }).running;

  it("begins with nothing where the reader is, under a new id", () => {
    const anew = startAnew(read, "s9", evening(4));
    expect(toRecord(anew)).toEqual({
      id: "s9",
      fields: {
        ...toRecord(openBook(evening(4))).fields,
        from: placeAt(0, 100),
        to: placeAt(0, 100),
      },
    });
  });

  it("is no touch: a book that nobody reads does not begin to count again", () => {
    const makeId = countIds();
    const hidden = continueSession(read, { seen: HIDE, now: evening(4), makeId }).running;
    const [stored] = endSession(startAnew(hidden, "s9", evening(5)), { now: evening(7), makeId });
    expect(stored?.fields).toMatchObject({ activeSeconds: 0, idleSeconds: 120 });
  });
});
