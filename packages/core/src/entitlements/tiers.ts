// The Free/Pro table: the one place that says what a module costs. Moving a feature between Free and Pro is one row here.
import type { ModuleId } from "../contracts/index.ts";

/** What a module costs the reader; `mixed` runs for everyone and has a Pro part inside. */
export type Tier = "free" | "pro" | "mixed";

/** The Free/Pro table, a row for each module that is not free. To look one module up, call `tierOf`. */
export const TIERS: Readonly<Record<ModuleId, Exclude<Tier, "free">>> = {
  "feature.sync": "pro",
  "feature.readlisten": "mixed", // the first book is free
  "feature.stats": "mixed", // today, the month, the year and the total are free
  "feature.converter": "pro",
  "feature.noteexport": "pro",
  "feature.aikeys": "mixed", // the free chapter of feature.aivoice needs the key too
  "feature.aivoice": "mixed", // one chapter is free
  "feature.gamemaker": "pro", // playing a finished gamebook, feature.gameplay, is free
};

/** Looks a module up in the Free/Pro table. A module without a row is free. */
export function tierOf(id: ModuleId): Tier {
  return TIERS[id] ?? "free";
}
