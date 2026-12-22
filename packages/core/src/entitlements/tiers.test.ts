import { tierOf } from "@app/core/entitlements";
import { describe, expect, it } from "vitest";

describe("tierOf", () => {
  it("answers free for a module without a row", () => {
    expect(tierOf("shell.registry")).toBe("free");
    expect(tierOf("feature.no-such-module")).toBe("free");
  });
});
