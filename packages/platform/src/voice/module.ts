// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.voice`. */
export const platformVoice = defineModule({
  id: "platform.voice",
  wave: 3,
  what: "The voices of the device, and six of our own beside them",
  needs: ["core.contracts", "platform.net"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
