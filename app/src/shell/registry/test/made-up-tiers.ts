// A Free/Pro table for tests that need a Pro module and a mixed one, so that moving a row of the real table breaks none
// of them. For tests only:
//   vi.mock("@app/core/entitlements", () => import("./test/made-up-tiers.ts"));
import type { ModuleId } from "@app/core/contracts";
import type { Tier } from "@app/core/entitlements";

const MADE_UP_TIERS: ReadonlyMap<ModuleId, Tier> = new Map([
  ["feature.sync", "pro"],
  ["feature.reader", "mixed"],
]);

/** Stands in for the `tierOf` of `core.entitlements`: `feature.sync` is Pro, `feature.reader` has a Pro part. */
export function tierOf(id: ModuleId): Tier {
  return MADE_UP_TIERS.get(id) ?? "free";
}
