// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.reminder`. */
export const platformReminder = defineModule({
  id: "platform.reminder",
  wave: 4,
  what: "Lets the phone remind the reader at the planned moments, also while the app is closed, and asks whether it may",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
