// Every number that the room shows. All of them come from `core.metrics` or from the records of the shelf; one that does not
// exist is `undefined` or 0, and whoever draws leaves it out.
import { type Outfit, stepsIn } from "@app/core/companion";
import { measure, type ReadingRecords } from "@app/core/metrics";
import { type Wardrobe, wardrobeOf } from "../wardrobe/wardrobe.ts";
import { type Collection, collectionOf } from "../finds/collection.ts";
import { type GuestList, guestListOf } from "../guests/guest-list.ts";
import { type GrowthNow, growthNow } from "../next-step.ts";
import { type Today, todayOf } from "../today.ts";
import { type Spine, spinesOf } from "./bookcase.ts";
import { lastBook, type ReadyBook } from "./last-books.ts";
import { daysOfMonth, type MonthDay } from "./month-dots.ts";

/** What the room knows of the reader. */
export interface RoomFacts {
  readonly today: string;
  /** How much of the goal is read today, and how the hedgehog feels. */
  readonly day: Today;
  readonly shelf: {
    readonly spines: readonly Spine[];
    readonly books: number;
    readonly finished: number;
  };
  readonly month: {
    readonly days: readonly MonthDay[];
    readonly daysWithBook: number;
    readonly seconds: number;
    /** The floors of the lighthouse: one for each day with a step. */
    readonly steps: number;
  };
  readonly secondsToday: number;
  /** 0 to 23, once there is one. */
  readonly favouriteHour: number | undefined;
  readonly growth: GrowthNow;
  /** The book on the desk, and how long the rest of it takes when that can be known. */
  readonly toRead: ReadyBook | undefined;
  readonly secondsLeft: number | undefined;
  readonly toHear: ReadyBook | undefined;
  /** What is in the jar, and what still waits in the boat. */
  readonly finds: Collection;
  /** Who leans on the sill of the window, and who was there before. */
  readonly guests: GuestList;
  /** What hangs in the wardrobe, and what of it is worn. */
  readonly clothes: Wardrobe & { readonly chosen: Outfit };
}

/**
 * Gathers what the things in the room show.
 *
 * @param goal - The minutes of a day that the reader wants to read.
 * @param openedFinds - The finds of how many steps were taken out of the boat.
 * @param outfit - What the hedgehog wears, and how many of its clothes were seen.
 */
export function gatherFacts(
  records: ReadingRecords,
  goal: number,
  openedFinds: number,
  outfit: Outfit,
): RoomFacts {
  const { today, books } = records;
  const month = today.slice(0, 7);
  const ofMonth = { days: { from: `${month}-01`, to: `${month}-31` } };
  const onShelf = books.filter(({ isOnShelf }) => isOnShelf);
  const toRead = lastBook(records, "text", false);
  return {
    today,
    day: todayOf(records, goal),
    shelf: {
      spines: spinesOf(books),
      books: onShelf.length,
      finished: onShelf.filter(({ isFinished }) => isFinished).length,
    },
    month: {
      days: daysOfMonth(records),
      daysWithBook: measure("days.active", records, ofMonth) ?? 0,
      seconds: measure("time.total", records, ofMonth) ?? 0,
      steps: stepsIn(records.sessions.filter(({ day }) => day.slice(0, 7) === month)),
    },
    secondsToday: measure("time.total", records, { days: { from: today, to: today } }) ?? 0,
    favouriteHour: measure("hour.favourite", records),
    growth: growthNow(records),
    toRead,
    secondsLeft: toRead && measure("book.timeLeft", records, { bookId: toRead.id }),
    toHear: lastBook(records, "audio", true),
    finds: collectionOf(records, openedFinds),
    guests: guestListOf(records),
    clothes: { ...wardrobeOf(records, outfit), chosen: outfit },
  };
}
