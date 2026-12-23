import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { readAppAddress } from "./target.ts";

describe("readAppAddress", () => {
  it("takes the address from the facts file", () => {
    expect(readAppAddress()).toBe(APP.platforms.find(({ id }) => id === "web")?.address);
  });

  it("says where to write a missing one", () => {
    expect(() => readAppAddress({ platforms: [{ id: "web", state: "later" }] })).toThrow(
      'give the platform "web" its `address` in app.config.ts',
    );
  });
});
