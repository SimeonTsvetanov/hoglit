// The Free/Pro table: the one place that says what a module costs. Moving a feature between Free and Pro is one row here.
import type { ModuleId } from "../contracts/index.ts";

/** What a module costs the reader; `mixed` runs for everyone and has a Pro part inside. */
export type Tier = "free" | "pro" | "mixed";

/** Only the modules that are not free have a row. TODO(T-09): the rows that docs/architecture/modules.mjs lists. */
const TIERS: Readonly<Record<ModuleId, Exclude<Tier, "free">>> = {};

/** Looks a module up in the Free/Pro table. A module without a row is free. */
export function tierOf(id: ModuleId): Tier {
  return TIERS[id] ?? "free";
}
