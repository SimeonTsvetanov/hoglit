// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { helpWords } from "./words.ts";

/** Describes `feature.help`. So far only its section in Settings is there, with the way to the privacy page. */
export const featureHelp = defineModule({
  id: "feature.help",
  wave: 1,
  what: "Help, privacy, licences, report a problem",
  needs: ["shell.layers", "shell.look", "shell.words"],
  switchedOff: "never",
  emits: [],
  hears: {},
  slots: {},
  settings: () => import("./ui/privacy-section.tsx").then((file) => file.PrivacySection),
  words: helpWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
