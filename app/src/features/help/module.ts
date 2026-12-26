// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { helpWords } from "./words.ts";

/** Describes `feature.help`: its three screens, and its section in Settings with the privacy page and the deletion. */
export const featureHelp = defineModule({
  id: "feature.help",
  wave: 1,
  what: "Help, privacy, licences, report a problem",
  needs: ["shell.layers", "shell.look", "shell.recorder", "shell.words"],
  switchedOff: "never",
  emits: ["history.deleted"],
  hears: {},
  slots: {
    "main.help": () => import("./ui/help-screen.tsx").then((file) => file.HelpScreen),
    "main.licences": () => import("./ui/licences-screen.tsx").then((file) => file.LicencesScreen),
    "main.report": () => import("./ui/report-screen.tsx").then((file) => file.ReportScreen),
    "alert.delete-history": () =>
      import("./ui/delete-history-alert.tsx").then((file) => file.DeleteHistoryAlert),
  },
  settings: {
    place: "privacy",
    load: () => import("./ui/privacy-section.tsx").then((file) => file.PrivacySection),
  },
  menu: { place: "help", label: "help.title", opens: "main.help" },
  words: helpWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
