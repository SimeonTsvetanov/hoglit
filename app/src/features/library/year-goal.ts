// How many books this year: the goal of the reader, and what is finished.
import { createSubscribers, type Failure, type ModuleContext } from "@app/core/contracts";
import { YEAR_GOAL } from "@app/core/library";
import { measure } from "@app/core/metrics";
import { localTimeOf } from "@app/core/sessions";
import { saveChoice, storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";
import { readMoment } from "../../shell/daylight/index.ts";
import { readKeptReading } from "../../shell/recorder/index.ts";

/** What there is to say about a year. */
export interface YearOfBooks {
  /** YYYY. */
  readonly year: string;
  readonly finished: number;
  /** Missing while the reader has chosen none. */
  readonly goal: number | undefined;
}

/** A book each month: where the choice begins. */
export const USUAL_YEAR = 12;
/** One each day. */
export const MOST_BOOKS = 366;

const changed = createSubscribers((cause) => {
  console.error("What draws the goal of the year failed to read it anew. Repair it:", cause);
});

/** Reads the year of today. `undefined` when the storage refuses it: a goal is no reason to alarm the reader. */
async function readYear({ bodyOf }: ModuleContext): Promise<YearOfBooks | undefined> {
  const storage = bodyOf(storagePort);
  const { day } = localTimeOf(readMoment());
  const year = day.slice(0, "YYYY".length);
  const [reading, goal] = await Promise.all([
    readKeptReading(storage, day),
    storage.read(YEAR_GOAL, year),
  ]);
  if (reading.state === "unreadable" || !goal.ok) return undefined;
  const days = { from: `${year}-01-01`, to: `${year}-12-31` };
  return {
    year,
    finished: measure("books.finished", reading.records, { days }) ?? 0,
    goal: goal.value?.books,
  };
}

/** Returns this year once it is read, and again when the goal or the books on the shelf change. */
export function useYearOfBooks(context: ModuleContext, asOf?: unknown): YearOfBooks | undefined {
  const [known, setKnown] = useState<YearOfBooks>();
  useEffect(() => {
    let isOver = false;
    const read = (): void => {
      void readYear(context).then((found) => {
        if (!isOver) setKnown(found);
      });
    };
    read();
    const end = changed.add(read);
    return () => {
      isOver = true;
      end();
    };
  }, [context, asOf]);
  return known;
}

/** Keeps the goal of a year, or drops it. Returns why that did not work. */
export async function keepYearGoal(
  { bodyOf }: ModuleContext,
  year: string,
  books: number | undefined,
): Promise<Failure | undefined> {
  const storage = bodyOf(storagePort);
  const kept =
    books === undefined
      ? await storage.remove(YEAR_GOAL, year)
      : await saveChoice(storage, { kind: YEAR_GOAL, id: year, fields: () => ({ books }) });
  if (!kept.ok) return kept.error;
  changed.callAll();
  return undefined;
}
