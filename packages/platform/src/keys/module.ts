// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.keys`. */
export const platformKeys = defineModule({
  id: "platform.keys",
  wave: 1,
  what: "Volume keys, keyboards and Bluetooth page turners as page-turn buttons",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
