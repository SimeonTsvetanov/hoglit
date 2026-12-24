// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { companionWords } from "./words.ts";

/** Describes `feature.companion`. */
export const featureCompanion = defineModule({
  id: "feature.companion",
  wave: 4,
  what: "The hedgehog on its boat, its name, its level and the numbers of the reader; its room, gifts and growth trail from wave 4",
  needs: [
    "core.companion",
    "core.library",
    "core.locator",
    "core.metrics",
    "core.sessions",
    "platform.storage",
    "shell.daylight",
    "shell.layers",
    "shell.look",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No hedgehog anywhere; reading is unchanged" },
  emits: ["companion.renamed"],
  hears: {
    "session.ended": () => import("./companion-store.ts").then((file) => file.tellCompanions),
    "book.finished": () => import("./companion-store.ts").then((file) => file.tellCompanions),
  },
  slots: {
    "main.companion": () =>
      import("./ui/companion-screen.tsx").then((file) => file.CompanionScreen),
    "shelf.companion": () => import("./ui/hero.tsx").then((file) => file.ShelfHero),
    "menu.companion": () => import("./ui/hero.tsx").then((file) => file.MenuHero),
  },
  menu: { place: "growth", label: "screen.title", opens: "main.companion" },
  words: companionWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
