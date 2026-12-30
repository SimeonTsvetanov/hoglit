// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.rewards`. */
export const coreRewards = defineModule({
  id: "core.rewards",
  wave: 4,
  what: "The 100 rewards and the seal of every year: what each is earned for, how far the reader is, and which were earned for ever",
  needs: ["core.contracts", "core.metrics", "core.sessions"],
});
