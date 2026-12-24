// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { onboardingWords } from "./words.ts";

/**
 * Describes `feature.onboarding`: all that joins it to the app, besides its two lines in `app/src/modules.ts`.
 *
 * Every part stands behind `import()`. The screen and the section are loaded when they are first shown.
 * `choose-opening.ts` is loaded at every start, before anything is drawn, so it stays small and imports no component.
 */
export const featureOnboarding = defineModule({
  id: "feature.onboarding",
  wave: 1,
  what: "Language, meet the hedgehog, first free book",
  needs: [
    "platform.files",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: {
    by: ["release"],
    readerNotices: "The app opens straight into the library",
  },
  emits: [],
  hears: {},
  slots: {
    "app.opening": () => import("./choose-opening.ts").then((file) => file.chooseOpening),
    "main.first-run": () => import("./ui/first-run-screen.tsx").then((file) => file.FirstRunScreen),
  },
  settings: {
    place: "language",
    load: () => import("./ui/language-section.tsx").then((file) => file.LanguageSection),
    isInMenu: true,
  },
  words: onboardingWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
