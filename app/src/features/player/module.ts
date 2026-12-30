// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { soundWords } from "../../shell/sound/index.ts";
import { playerWords } from "./words.ts";

/** Describes `feature.player`. Everything is loaded when the first recording is opened. */
export const featurePlayer = defineModule({
  id: "feature.player",
  wave: 2,
  what: "Listening screen: chapters, speed, sleep timer, sound",
  needs: [
    "core.contracts",
    "core.library",
    "core.locator",
    "engine.player",
    "platform.media",
    "platform.storage",
    "shell.layers",
    "shell.look",
    "shell.motion",
    "shell.reading",
    "shell.recorder",
    "shell.sound",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "Audiobooks stay on the shelf but do not play" },
  emits: ["position.changed", "chapter.ended", "book.finished"],
  hears: {
    "book.added": () => import("./hear-events.ts").then((file) => file.offerNewBook),
    "book.removed": () => import("./hear-events.ts").then((file) => file.takeBookAway),
  },
  slots: {
    "full.player": () => import("./ui/player-screen.tsx").then((file) => file.PlayerScreen),
    "sheet.chapters": () => import("./ui/chapters-sheet.tsx").then((file) => file.ChaptersSheet),
    "sheet.speed": () => import("./ui/speed-sheet.tsx").then((file) => file.SpeedSheet),
    "sheet.sound": () => import("./ui/sound-sheet.tsx").then((file) => file.SoundSheet),
    "app.car": () => import("./car/follow-car.ts").then((file) => file.followCar),
    "sheet.sleep": () => import("./ui/sleep-sheet.tsx").then((file) => file.SleepSheet),
  },
  words: playerWords,
  sharedWords: [soundWords],
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
