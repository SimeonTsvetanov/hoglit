// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { reminderWords } from "./words.ts";

/** Describes `feature.reminder`. */
export const featureReminder = defineModule({
  id: "feature.reminder",
  wave: 4,
  what: "Reminds the reader of the book once a day on an Android phone, at an hour that they choose and only while the goal of the day is not reached",
  needs: [
    "core.companion",
    "core.metrics",
    "core.sessions",
    "platform.reminder",
    "platform.storage",
    "shell.daylight",
    "shell.layers",
    "shell.look",
    "shell.recorder",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No reminder" },
  emits: [],
  hears: {
    "session.ended": () => import("./plan-anew.ts").then((file) => file.planAnew),
  },
  slots: {
    "app.reminder": () => import("./follow-reminder.ts").then((file) => file.followReminder),
  },
  settings: {
    place: "reminder",
    load: () => import("./ui/reminder-section.tsx").then((file) => file.ReminderSection),
  },
  words: reminderWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
