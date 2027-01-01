import { describe, expect, it } from "vitest";
import { createAndroidReminder, type ReminderBridge } from "./android.ts";
import type { Reminder } from "./port.ts";
import { REMINDER_KIT } from "./test/kit.ts";
import { createMadeUpPhone } from "./test/made-up-phone.ts";
import { createNoReminder } from "./web.ts";

/** A phone that answers the way ReminderPlugin.kt does. */
function createBench() {
  const phone = createMadeUpPhone();
  const bridge: ReminderBridge = {
    nativePromise: async (_plugin, method, options) => {
      if (method === "leave") return { leave: await phone.body.leave() };
      if (method === "ask") return { leave: await phone.body.ask() };
      if (method === "openSettings") return phone.body.openSettings();
      return phone.body.plan((options as { readonly reminders: readonly Reminder[] }).reminders);
    },
  };
  const { remind } = createAndroidReminder(bridge);
  if (remind === undefined) throw new Error("The phone cannot remind.");
  return { ...phone, body: remind };
}

describe("the reminders of an Android phone", () => {
  it.each(REMINDER_KIT)("$promise", ({ run }) => run(createBench()));

  it("lead to the settings of the phone", async () => {
    const { body, timesOpened } = createBench();
    await body.openSettings();
    expect(timesOpened()).toBe(1);
  });
});

it("says that a browser cannot remind", () => {
  expect(createNoReminder().remind).toBeUndefined();
});
