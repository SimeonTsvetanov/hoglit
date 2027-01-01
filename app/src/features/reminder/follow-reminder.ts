// Keeps the reminders of a phone true for as long as the app runs, and lets the phone ask once whether it may show them. The app
// starts it through the slot `app.reminder`.
import type { ModuleContext } from "@app/core/contracts";
import { type Reminders, reminderPort } from "@app/platform/reminder";
import { storagePort } from "@app/platform/storage";
import { readMoment } from "../../shell/daylight/index.ts";
import { FIRST_RUN, type FollowReminder, followScreens } from "../../shell/layers/index.ts";
import { readChoice } from "./reminder-choice.ts";
import { plansAreWrittenBy } from "./plan-anew.ts";
import { writePlan } from "./write-plan.ts";

/** The home screen with nothing over it, as `followScreens` tells it. */
const ONLY_HOME = "[]";
/** The question comes when the home screen has come to rest, and not while something still goes away from it. */
const REST_MS = 1500;

/** Plans now and after each change, and asks when the reader is at home for the first time. */
export const followReminder: FollowReminder = ({ context, words }) => {
  const { remind } = context.bodyOf(reminderPort);
  if (remind === undefined) return;
  let last = Promise.resolve();
  // One after the other: an older plan must not come after a newer one.
  const write = (): Promise<void> => {
    last = last
      .then(() => writePlan({ context, words, remind, now: readMoment }))
      .catch((cause: unknown) => {
        console.warn("The phone keeps the reminders that it has:", cause);
      });
    return last;
  };
  plansAreWrittenBy(write);
  words.subscribe(() => void write());
  // Also when the app goes away: by then the goal, the name or the reading of today may be others.
  document.addEventListener("visibilitychange", () => void write());
  void write();
  askAtHome(context, remind);
};

/** Lets the phone ask once, on the home screen after the first run: in the middle of a book it would only disturb. */
function askAtHome(context: ModuleContext, remind: Reminders): void {
  let waiting: ReturnType<typeof setTimeout> | undefined;
  followScreens((screens) => {
    clearTimeout(waiting);
    if (screens !== ONLY_HOME) return;
    waiting = setTimeout(() => {
      askOnce(context, remind).catch((cause: unknown) => {
        console.warn("The phone did not ask whether it may remind:", cause);
      });
    }, REST_MS);
  });
}

async function askOnce(context: ModuleContext, remind: Reminders): Promise<void> {
  if ((await remind.leave()) !== "open") return;
  const storage = context.bodyOf(storagePort);
  const [choice, firstRun] = await Promise.all([
    readChoice(storage),
    storage.read(FIRST_RUN, "app"),
  ]);
  if (choice.isOn && firstRun.ok && firstRun.value?.isDone === true) await remind.ask();
}
