// How a tier is looked up. The rows are not repeated here, so that moving one breaks no test of the lookup; that they are
// the right ones is checked against the module list, in contracts/paper.test.ts.
import type { ModuleId } from "@app/core/contracts";
import { tierOf, TIERS } from "@app/core/entitlements";
import { describe, expect, it } from "vitest";

describe("tierOf", () => {
  it.each(Object.entries(TIERS))("answers what the row of %s says: %s", (id, tier) => {
    expect(tierOf(id as ModuleId)).toBe(tier);
  });

  it("answers free for a module without a row", () => {
    expect(tierOf("shell.registry")).toBe("free");
    expect(tierOf("feature.no-such-module")).toBe("free");
  });
});
