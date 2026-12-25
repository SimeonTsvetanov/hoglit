// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.voice`. */
export const platformVoice = defineModule({
  id: "platform.voice",
  wave: 3,
  what: "The phone's own voices",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
