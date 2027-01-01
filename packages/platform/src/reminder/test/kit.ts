// The kit of the port for reminders: what every body promises. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { Reminder, Reminders } from "../port.ts";

/** One phone that has never asked, and the body that plans its reminders. */
export interface ReminderBench {
  readonly body: Reminders;
  /** What the phone has planned now. */
  readonly planned: () => readonly Reminder[];
  /** How often the phone has asked the reader. They say yes. */
  readonly timesAsked: () => number;
}

const ON_SATURDAY: Reminder = { at: "2027-01-02T20:00", title: "Quill", text: "One page?" };
const ON_SUNDAY: Reminder = { at: "2027-01-03T20:00", title: "Quill", text: "Two pages?" };

function assertSame(given: unknown, wanted: unknown): void {
  const [is, should] = [JSON.stringify(given), JSON.stringify(wanted)];
  if (is !== should) throw new Error(`It is ${is} and not ${should}.`);
}

/**
 * Everything a body for reminders promises.
 *
 * @example
 * it.each(REMINDER_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const REMINDER_KIT: readonly KitCheck<ReminderBench>[] = [
  {
    promise: "puts each plan in the place of the one before",
    run: async ({ body, planned }: ReminderBench): Promise<void> => {
      await body.plan([ON_SATURDAY, ON_SUNDAY]);
      assertSame(planned(), [ON_SATURDAY, ON_SUNDAY]);
      await body.plan([ON_SUNDAY]);
      assertSame(planned(), [ON_SUNDAY]);
      await body.plan([]);
      assertSame(planned(), []);
    },
  },
  {
    promise: "asks the reader only when it is told to, and remembers the answer",
    run: async ({ body, timesAsked }: ReminderBench): Promise<void> => {
      assertSame([await body.leave(), timesAsked()], ["open", 0]);
      assertSame(await body.ask(), "given");
      assertSame([await body.leave(), await body.ask(), timesAsked()], ["given", "given", 1]);
    },
  },
];
