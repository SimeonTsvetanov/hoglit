// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { aboutWords } from "./words.ts";

/** Describes `feature.about`. */
export const featureAbout = defineModule({
  id: "feature.about",
  wave: 1,
  what: "What Hoglit is, which version runs and what is new in it; the way to the home screen",
  needs: ["core.sessions", "platform.storage", "shell.layers", "shell.look", "shell.words"],
  switchedOff: {
    by: ["release"],
    readerNotices:
      "No About in the menu, and nobody offers to install the app; reading is unchanged",
  },
  emits: [],
  hears: {
    "session.ended": () => import("./news.ts").then((file) => file.lookAgain),
  },
  slots: {
    "main.about": () => import("./ui/about-screen.tsx").then((file) => file.AboutScreen),
    "sheet.install": () => import("./ui/install-sheet.tsx").then((file) => file.InstallSheet),
    "shelf.news": () => import("./ui/shelf-news.tsx").then((file) => file.ShelfNews),
  },
  settings: {
    place: "install",
    load: () => import("./ui/install-section.tsx").then((file) => file.InstallSection),
    isInMenu: true,
  },
  menu: { place: "about", label: "about.title", opens: "main.about" },
  words: aboutWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
