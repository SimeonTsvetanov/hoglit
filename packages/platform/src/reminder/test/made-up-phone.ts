// A phone that reminds, for tests: the reader answers when the test says so, and the plan can be read.
import type { Reminder, ReminderLeave, Reminders } from "../port.ts";

/** What such a phone can do wrong, so that the kit has something to catch. */
export type Fault = "adds to the plan" | "asks again and again";

/** The phone, and what the test does with it. */
export interface MadeUpPhone {
  readonly body: Reminders;
  /** What the reader will say, or has said in the settings of the phone. */
  readonly answer: (leave: Exclude<ReminderLeave, "open">) => void;
  readonly planned: () => readonly Reminder[];
  /** How often the phone has asked. */
  readonly timesAsked: () => number;
  /** How often its settings were opened. */
  readonly timesOpened: () => number;
}

/** Makes one that has never asked. */
export function createMadeUpPhone(fault?: Fault): MadeUpPhone {
  let leave: ReminderLeave = "open";
  let next: Exclude<ReminderLeave, "open"> = "given";
  let plan: readonly Reminder[] = [];
  let asked = 0;
  let opened = 0;
  return {
    body: {
      leave: () => Promise.resolve(leave),
      ask: () => {
        if (leave === "open" || fault === "asks again and again") asked += 1;
        if (leave === "open") leave = next;
        return Promise.resolve(leave);
      },
      openSettings: () => {
        opened += 1;
        return Promise.resolve();
      },
      plan: (reminders) => {
        plan = fault === "adds to the plan" ? [...plan, ...reminders] : reminders;
        return Promise.resolve();
      },
    },
    answer: (said) => {
      next = said;
      if (leave !== "open") leave = said;
    },
    planned: () => plan,
    timesAsked: () => asked,
    timesOpened: () => opened,
  };
}
