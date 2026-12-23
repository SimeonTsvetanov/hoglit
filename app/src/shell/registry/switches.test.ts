// Which switch acts on which module. All positions of the four together are in switch-combinations.test.ts.
import { describe, expect, it, vi } from "vitest";
import { featureModule } from "./test/example-modules.ts";
import { hasSwitch, type SwitchStates, switchedOffBy } from "./switches.ts";

vi.mock("@app/core/entitlements", () => import("./test/made-up-tiers.ts"));

const allOn: SwitchStates = { dormant: new Set(), hasPro: true, personalOff: new Set() };
const readerNotices = "No reminder";
const reminder = featureModule("feature.reminder", {
  switchedOff: { by: ["release", "personal"], readerNotices },
});
const asleep: SwitchStates = { ...allOn, dormant: new Set([reminder.id]) };
const hidden: SwitchStates = { ...allOn, personalOff: new Set([reminder.id]) };
const withoutPro: SwitchStates = { ...allOn, hasPro: false };

describe("switchedOffBy", () => {
  it("answers build for a module that is not in this build", () => {
    expect(switchedOffBy(undefined, allOn)).toBe("build");
  });

  it("answers release or personal for a module whose manifest names that switch", () => {
    expect(switchedOffBy(reminder, asleep)).toBe("release");
    expect(switchedOffBy(reminder, hidden)).toBe("personal");
  });

  it("answers nothing for a module that is on, whatever other modules do", () => {
    expect(switchedOffBy(reminder, allOn)).toBeUndefined();
    const stats = { ...reminder, id: "feature.stats" } as const;
    expect(switchedOffBy(stats, asleep)).toBeUndefined();
    expect(switchedOffBy(stats, hidden)).toBeUndefined();
  });

  it("does not let release or personal act on a module that does not name it", () => {
    const personalOnly = { ...reminder, switchedOff: { by: ["personal"], readerNotices } } as const;
    const releaseOnly = { ...reminder, switchedOff: { by: ["release"], readerNotices } } as const;
    const never = { ...reminder, switchedOff: "never" } as const;
    expect(switchedOffBy(personalOnly, asleep)).toBeUndefined();
    expect(switchedOffBy(releaseOnly, hidden)).toBeUndefined();
    expect(switchedOffBy(never, asleep)).toBeUndefined();
    expect(switchedOffBy(never, hidden)).toBeUndefined();
  });

  it.each([
    ["feature.sync", "is Pro", "pro"],
    ["feature.reader", "has a Pro part inside", undefined],
    ["feature.reminder", "is free", undefined],
  ] as const)("without Pro, %s, which %s → switchedOffBy: %s", (id, _, offBy) => {
    // Whatever its manifest says: that a module is Pro is a row of the table and nothing else.
    expect(switchedOffBy({ ...reminder, id }, withoutPro)).toBe(offBy);
    expect(switchedOffBy({ ...reminder, id, switchedOff: "never" }, withoutPro)).toBe(offBy);
    expect(switchedOffBy({ ...reminder, id }, allOn)).toBeUndefined();
  });
});

describe("hasSwitch", () => {
  it("reads the switches from the manifest", () => {
    expect(hasSwitch(reminder, "personal")).toBe(true);
    expect(hasSwitch(reminder, "build")).toBe(false);
    expect(hasSwitch({ ...reminder, switchedOff: "never" }, "personal")).toBe(false);
  });
});
