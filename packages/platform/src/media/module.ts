// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.media`. */
export const platformMedia = defineModule({
  id: "platform.media",
  wave: 2,
  what: "What plays now, on the lock screen and the buttons of a headset; keep-screen-on later",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
