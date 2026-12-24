// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { helpWords } from "./words.ts";

/** Describes `feature.help`. So far it has its section in Settings, with the way to the privacy page and the deletion. */
export const featureHelp = defineModule({
  id: "feature.help",
  wave: 1,
  what: "Help, privacy, licences, report a problem",
  needs: ["shell.layers", "shell.look", "shell.recorder", "shell.words"],
  switchedOff: "never",
  emits: [],
  hears: {},
  slots: {
    "alert.delete-history": () =>
      import("./ui/delete-history-alert.tsx").then((file) => file.DeleteHistoryAlert),
  },
  settings: () => import("./ui/privacy-section.tsx").then((file) => file.PrivacySection),
  words: helpWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
