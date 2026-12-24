// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { nowbarWords } from "./words.ts";

/** Describes `feature.nowbar`. Its bar is loaded with the first recording that is opened. */
export const featureNowbar = defineModule({
  id: "feature.nowbar",
  wave: 2,
  what: "The small bar that shows what is playing",
  needs: ["engine.player", "shell.layers", "shell.look", "shell.words"],
  switchedOff: { by: ["release"], readerNotices: "No mini player; the player still works" },
  emits: [],
  hears: {},
  slots: {
    "app.bar": () => import("./ui/now-bar.tsx").then((file) => file.NowBar),
  },
  words: nowbarWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
