// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { statsWords } from "./words.ts";

/** Describes `feature.stats`. */
export const featureStats = defineModule({
  id: "feature.stats",
  wave: 4,
  what: "The month as a calendar of days with a book, the year and the total; the month that opens first comes later in wave 4",
  needs: [
    "core.companion",
    "core.metrics",
    "core.sessions",
    "platform.storage",
    "shell.daylight",
    "shell.layers",
    "shell.look",
    "shell.motion",
    "shell.recorder",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: {
    by: ["release"],
    readerNotices: "No statistics on screen; everything is still recorded",
  },
  emits: [],
  hears: {
    "session.ended": () => import("./read-anew.ts").then((file) => file.readAnew),
    "session.removed": () => import("./read-anew.ts").then((file) => file.readAnew),
    "book.finished": () => import("./read-anew.ts").then((file) => file.readAnew),
  },
  slots: {
    "main.stats": () => import("./ui/stats-screen.tsx").then((file) => file.StatsScreen),
  },
  menu: { place: "reading", label: "menu.row", opens: "main.stats" },
  words: statsWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
