// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { soundWords } from "./words.ts";

/** Describes `shell.sound`. */
export const shellSound = defineModule({
  id: "shell.sound",
  wave: 2,
  what: "What the player and the voice share: speed, sleep timer, the sessions and the place of what is heard",
  needs: [
    "core.contracts",
    "core.locator",
    "engine.player",
    "platform.storage",
    "shell.look",
    "shell.recorder",
    "shell.words",
  ],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: soundWords,
});
