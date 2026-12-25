// What the clock and the window say: the time of the phone, who leans on the sill, and what is outside.
import { GUEST_TEXTS } from "../../guests/guest-names.ts";
import { writeHour, writeSeconds } from "../../write-amount.ts";
import { type Describe, wordsOf } from "./describe-kit.ts";
import type { RoomTime } from "./use-room-light.ts";

/** Writes the time as the phone does: "10:15", "10:15 AM". */
export function writeClock(
  { hours, minutes }: Pick<RoomTime, "hours" | "minutes">,
  language: string,
): string {
  return new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 0, 1, hours, minutes)));
}

/** The time, and how much was read by it. */
export const clock: Describe = ({ facts, time }, { say, fill, language }) =>
  wordsOf(fill(say("room.clock.title"), { clock: writeClock(time, language) }), [
    facts.secondsToday >= 60
      ? fill(say("room.clock.today"), { time: writeSeconds(facts.secondsToday, language) })
      : undefined,
    facts.favouriteHour === undefined
      ? say("room.clock.hands")
      : fill(say("room.clock.hour"), { hour: writeHour(facts.favouriteHour, language) }),
  ]);

const PARTS = {
  day: "room.window.day",
  sunset: "room.window.sunset",
  night: "room.window.night",
} as const;

const SEASONS = {
  winter: "room.window.season.winter",
  spring: "room.window.season.spring",
  summer: "room.window.season.summer",
  autumn: "room.window.season.autumn",
} as const;

/** Who leans on the sill comes first. Else it says when the next guest comes, and what is outside. */
export const window: Describe = ({ facts: { guests }, time, ways }, { say, sayCount, fill }) => {
  const book = [say("room.window.guests"), ways.guests] as const;
  if (guests.here !== undefined) {
    const { name, story } = GUEST_TEXTS[guests.here];
    const title = fill(say("room.window.guest"), { guest: say(name) });
    return wordsOf(title, [say(story), say("room.window.stays")], ...book);
  }
  return wordsOf(
    say(PARTS[time.partOfDay]),
    [say(SEASONS[time.season]), sayCount("guests.next", guests.until), say("room.window.follows")],
    ...book,
  );
};
