// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { settingsWords } from "./words.ts";

/** Describes `feature.settings`. */
export const featureSettings = defineModule({
  id: "feature.settings",
  wave: 1,
  what: "All settings; every module adds its own section",
  needs: ["platform.window", "shell.registry", "shell.layers", "shell.look", "shell.words"],
  switchedOff: "never",
  emits: ["look.changed"],
  hears: {},
  slots: {
    "main.settings": () => import("./ui/settings-screen.tsx").then((file) => file.SettingsScreen),
  },
  settings: {
    place: "look",
    load: () => import("./ui/look-section.tsx").then((file) => file.LookSection),
    isInMenu: true,
  },
  menu: { place: "settings", label: "settings.title", opens: "main.settings" },
  words: settingsWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
