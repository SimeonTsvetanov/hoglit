// Gives the phone its reminders: the days of plan-days.ts, each with a line of the hedgehog.
import {
  COMPANION_NAME,
  COMPANION_NAME_ID,
  DAILY_GOAL,
  DAILY_GOAL_ID,
  USUAL_GOAL,
} from "@app/core/companion";
import type { ModuleContext } from "@app/core/contracts";
import { numberOfDay, secondsByDay } from "@app/core/metrics";
import { localTimeOf, type Moment, OPEN_SESSION } from "@app/core/sessions";
import type { Reminder, Reminders } from "@app/platform/reminder";
import { type StoragePort, storagePort } from "@app/platform/storage";
import { readKeptReading } from "../../shell/recorder/index.ts";
import { fillText, type Words, writeMinutes } from "../../shell/words/index.ts";
import { readChoice } from "./reminder-choice.ts";
import { messageWords } from "./messages/message-words.ts";
import { type Occasion, type PlannedDay, planDays, type ReaderNow } from "./plan-days.ts";

/** The lines for each occasion. Which one comes is decided by the day, so two days in a row never say the same. */
const LINES = {
  almost: ["almost.1", "almost.2"],
  daily: [
    "daily.1",
    "daily.2",
    "daily.3",
    "daily.4",
    "daily.5",
    "daily.6",
    "daily.7",
    "daily.8",
    "daily.9",
    "daily.10",
  ],
  weekly: ["weekly.1", "weekly.2"],
  last: ["last"],
} as const satisfies Readonly<Record<Occasion, readonly string[]>>;

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;

/** What {@link writePlan} works with. */
interface PlanParts {
  readonly context: ModuleContext;
  readonly words: Words;
  readonly remind: Reminders;
  /** Reads the clock of the reader. */
  readonly now: () => Moment;
}

/** Plans all reminders anew, from what is kept at this moment. */
export async function writePlan({ context, words, remind, now }: PlanParts): Promise<void> {
  const storage = context.bodyOf(storagePort);
  const [choice, name, reader] = await Promise.all([
    readChoice(storage),
    storage.read(COMPANION_NAME, COMPANION_NAME_ID),
    readReader(storage, now()),
    words.load(messageWords),
  ]);
  const texts = words.textsOf(messageWords);
  // Either was true before, so the plan from then stays: nobody reads a number that is not known.
  if (reader === undefined || texts === undefined) return;
  const title = (name.ok ? name.value?.name : undefined) ?? texts.name;
  const time = writeMinutes(Math.max(reader.goal - reader.minutesRead, 1), words.language());
  const write = ({ day, at, occasion }: PlannedDay): Reminder => {
    const lines = LINES[occasion];
    const line = lines[numberOfDay(day) % lines.length] ?? lines[0];
    return { at, title, text: fillText(texts[line], { time }) };
  };
  await remind.plan(planDays(choice, reader).map(write));
}

/** Reads how the day of the reader stands, with the book that is open now. `undefined`: the storage gives nothing. */
async function readReader(storage: StoragePort, moment: Moment): Promise<ReaderNow | undefined> {
  const { day: today } = localTimeOf(moment);
  const [kept, open, goal] = await Promise.all([
    readKeptReading(storage, today),
    storage.list(OPEN_SESSION),
    storage.read(DAILY_GOAL, DAILY_GOAL_ID),
  ]);
  if (kept.state === "unreadable") return undefined;
  const ended = new Set(kept.records.sessions.map(({ id }) => id));
  const stillOpen = open.ok ? open.value.records.filter(({ id }) => !ended.has(id)) : [];
  const sessions = [...kept.records.sessions, ...stillOpen];
  const seconds = secondsByDay({ ...kept.records, sessions }).get(today) ?? 0;
  return {
    today,
    minute: (Math.floor(moment.at / MS_PER_MINUTE) + moment.utcOffsetMinutes) % MINUTES_PER_DAY,
    minutesRead: Math.floor(seconds / 60),
    goal: (goal.ok ? goal.value?.minutes : undefined) ?? USUAL_GOAL,
  };
}
