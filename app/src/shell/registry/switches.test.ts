import { describe, expect, it } from "vitest";
import { featureModule } from "./test/example-modules.ts";
import { hasSwitch, type SwitchStates, switchedOffBy } from "./switches.ts";

const allOn: SwitchStates = { dormant: new Set(), hasPro: true, personalOff: new Set() };
const readerNotices = "No reminder";
const releasable = featureModule("feature.reminder", {
  switchedOff: { by: ["release", "personal"], readerNotices },
});

describe("switchedOffBy", () => {
  it("answers build for a module that is not in this build", () => {
    expect(switchedOffBy(undefined, allOn)).toBe("build");
  });

  it("answers release for a dormant module whose manifest names that switch", () => {
    const states = { ...allOn, dormant: new Set([releasable.id]) };
    expect(switchedOffBy(releasable, states)).toBe("release");
  });

  it("answers nothing for a module that is on", () => {
    expect(switchedOffBy(releasable, allOn)).toBeUndefined();
    const otherSleeps = { ...allOn, dormant: new Set(["feature.stats"] as const) };
    expect(switchedOffBy(releasable, otherSleeps)).toBeUndefined();
  });

  it("does not let the release switch act on a module that does not name it", () => {
    const states = { ...allOn, dormant: new Set([releasable.id]) };
    const by = ["personal"] as const;
    const personalOnly = { ...releasable, switchedOff: { by, readerNotices } };
    expect(switchedOffBy(personalOnly, states)).toBeUndefined();
    expect(switchedOffBy({ ...releasable, switchedOff: "never" }, states)).toBeUndefined();
  });
});

describe("hasSwitch", () => {
  it("reads the switches from the manifest", () => {
    expect(hasSwitch(releasable, "personal")).toBe(true);
    expect(hasSwitch(releasable, "build")).toBe(false);
    expect(hasSwitch({ ...releasable, switchedOff: "never" }, "personal")).toBe(false);
  });
});
