// What holds for every session, whatever the reader, the clock and the time zone do. fast-check makes the stories up.
// When one fails, the message holds a seed and a path: `fc.assert(property, { seed, path, endOnFailure: true })` runs it
// again. Copy the story it ends with into continue-session.test.ts.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SESSION, type Seen, type SessionRecord } from "@app/core/sessions";
import {
  CHECK,
  HIDE,
  jumpTo,
  minutesLater,
  readStory,
  type StoryLine,
  TOUCH,
  turnTo,
  ZONES,
} from "./test/made-up-sessions.ts";

const anySeen: fc.Arbitrary<Seen> = fc.oneof(
  fc.constantFrom<Seen>(CHECK, TOUCH, HIDE),
  fc
    .tuple(fc.constantFrom(turnTo, jumpTo), fc.nat(2), fc.nat(1_000))
    .map(([goTo, chapter, before]) => goTo(chapter, before)),
);

/** Minutes that pass between two lines of a story: mostly a few, sometimes days. */
const anyWait = fc.oneof(
  { weight: 5, arbitrary: fc.double({ min: 0, max: 8, noNaN: true }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 5_000 }) },
);

/** A story on a clock that only goes forward, in one time zone. The last line is the end. */
const anySoundStory = fc
  .array(fc.tuple(anyWait, anySeen), { minLength: 1, maxLength: 30 })
  .map((waits) => {
    let minutes = 0;
    return waits.map(([wait, seen]): StoryLine => {
      // Whole milliseconds, as a clock gives them.
      minutes += Math.round(wait * 60_000) / 60_000;
      const now = minutesLater(minutes);
      return [{ ...now, at: Math.round(now.at) }, seen];
    });
  });

/** A story in which the clock and the time zone jump about. */
const anyWildStory = fc
  .array(
    fc.tuple(fc.integer({ min: -5_000_000, max: 5_000_000 }), fc.constantFrom(...ZONES), anySeen),
    { minLength: 1, maxLength: 30 },
  )
  .map((lines) =>
    lines.map(([minutes, zone, seen]): StoryLine => [minutesLater(minutes, zone), seen]),
  );

function tell(story: readonly StoryLine[]): readonly SessionRecord[] {
  const [closed] = story.at(-1) ?? [minutesLater(0)];
  return readStory(minutesLater(0), story.slice(0, -1), closed);
}

const sumOf = (stored: readonly SessionRecord[], field: "activeSeconds" | "wordSeconds"): number =>
  stored.reduce((sum, { fields }) => sum + fields[field], 0);

describe("any session", () => {
  it("can be stored, with a chain of parts and days that never go back", async () => {
    await fc.assert(
      fc.property(anyWildStory, (story) => {
        const stored = tell(story);
        for (const [i, { id, fields }] of stored.entries()) {
          expect(SESSION.check({ ...fields, id, version: SESSION.version })).toMatchObject({
            ok: true,
          });
          expect(fields.continues).toBe(stored[i - 1]?.id);
          expect(fields.day > (stored[i - 1]?.fields.day ?? "")).toBe(true);
        }
      }),
    );
  });

  it("has at most 5 active minutes for the opening and for each thing that was seen", async () => {
    await fc.assert(
      fc.property(anyWildStory, (story) => {
        expect(sumOf(tell(story), "activeSeconds")).toBeLessThanOrEqual(story.length * 300);
      }),
    );
  });

  it("has no more time for its words than was active, all parts together", async () => {
    await fc.assert(
      fc.property(anyWildStory, (story) => {
        const stored = tell(story);
        // Each part rounds its seconds down.
        const active = sumOf(stored, "activeSeconds") + stored.length;
        expect(sumOf(stored, "wordSeconds")).toBeLessThanOrEqual(active);
      }),
    );
  });
});

describe("any session on a sound clock", () => {
  it("lies on one day, and never counts more time than has passed", async () => {
    await fc.assert(
      fc.property(anySoundStory, (story) => {
        for (const { fields } of tell(story)) {
          const { startedAt, endedAt, activeSeconds, idleSeconds, utcOffsetMinutes } = fields;
          const dayOf = (at: number) => Math.floor((at / 60_000 + utcOffsetMinutes) / (24 * 60));
          // The end of a day is the midnight that begins the next one.
          expect(dayOf(Math.max(startedAt, endedAt - 1))).toBe(dayOf(startedAt));
          const passed = (endedAt - startedAt) / 1_000;
          expect(activeSeconds + idleSeconds).toBeLessThanOrEqual(passed);
          expect(activeSeconds + idleSeconds).toBeGreaterThan(passed - 2); // both are rounded down
        }
      }),
    );
  });

  it("is stored just the same, however often the clock is looked at", async () => {
    await fc.assert(
      fc.property(anySoundStory, (story) => {
        const opened = minutesLater(0).at;
        const checkedOften = story.flatMap(([now, seen], i): readonly StoryLine[] => {
          const before = story[i - 1]?.[0].at ?? opened;
          const between = [0.1, 0.5, 0.9].map((part) => ({
            ...now,
            at: Math.round(before + (now.at - before) * part),
          }));
          return [...between.map((moment): StoryLine => [moment, CHECK]), [now, seen]];
        });
        expect(tell(checkedOften)).toEqual(tell(story));
      }),
    );
  });
});
