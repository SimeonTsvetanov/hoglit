// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { backupWords } from "./words.ts";

/** Describes `feature.backup`. What reads and writes the file is loaded with the first backup. */
export const featureBackup = defineModule({
  id: "feature.backup",
  wave: 4,
  what: "Everything in one file, and back again",
  needs: [
    "core.companion",
    "core.contracts",
    "core.library",
    "core.locator",
    "core.lookup",
    "core.notes",
    "core.rewards",
    "core.sessions",
    "core.sync",
    "engine.backup",
    "platform.files",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.panes",
    "shell.recorder",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No manual backup" },
  emits: [],
  hears: {},
  slots: {
    "sheet.backup": () => import("./ui/backup-sheet.tsx").then((file) => file.BackupSheet),
    "sheet.restore": () => import("./ui/restore-sheet.tsx").then((file) => file.RestoreSheet),
  },
  settings: {
    place: "backup",
    load: () => import("./ui/backup-section.tsx").then((file) => file.BackupSection),
  },
  words: backupWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
