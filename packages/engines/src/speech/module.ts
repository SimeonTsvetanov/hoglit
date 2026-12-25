// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.speech`. */
export const engineSpeech = defineModule({
  id: "engine.speech",
  wave: 3,
  what: "Reads a book aloud, sentence by sentence, with a voice of the device",
  needs: ["core.contracts", "core.locator", "core.text", "platform.voice"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
