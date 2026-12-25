// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { soundWords } from "../../shell/sound/index.ts";
import { readaloudWords } from "./words.ts";

/** Describes `feature.readaloud`. The voice is loaded when somebody asks for it. */
export const featureReadaloud = defineModule({
  id: "feature.readaloud",
  wave: 3,
  what: "Reads the open book aloud with a voice of the device, marks the sentence and turns the pages",
  needs: [
    "core.contracts",
    "core.library",
    "core.locator",
    "core.sessions",
    "engine.player",
    "engine.speech",
    "platform.media",
    "platform.storage",
    "platform.voice",
    "shell.layers",
    "shell.look",
    "shell.reading",
    "shell.recorder",
    "shell.sound",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No read-aloud" },
  emits: ["position.changed", "chapter.ended", "book.finished"],
  hears: {},
  slots: {
    "reader.row": () => import("./ui/start-row.tsx").then((file) => file.StartRow),
    "reader.voice": () => import("./ui/voice-bar.tsx").then((file) => file.VoiceBar),
    "sheet.voice": () => import("./ui/voice-sheet.tsx").then((file) => file.VoiceSheet),
  },
  words: readaloudWords,
  sharedWords: [soundWords],
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
