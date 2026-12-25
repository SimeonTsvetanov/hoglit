// What the hedgehog wears.
import { WEARS_NOTHING } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { wornBy } from "./worn.ts";

describe("what the hedgehog wears", () => {
  it("belongs to its age while nobody has chosen", () => {
    expect(wornBy("baby", {})).toEqual(["beanie"]);
    expect(wornBy("bookLover", {})).toEqual(["round-glasses"]);
    expect(wornBy("sage", {})).toEqual(["round-glasses", "laurel"]);
  });

  it("is what the reader has chosen, place by place, with the hat on top", () => {
    expect(wornBy("baby", { head: "beret", neck: "scarf" })).toEqual(["scarf", "beret"]);
    expect(wornBy("sage", { head: "crown" })).toEqual(["round-glasses", "crown"]);
  });

  it("can be nothing at all", () => {
    expect(wornBy("sage", { head: WEARS_NOTHING, eyes: WEARS_NOTHING })).toEqual([]);
  });

  it("does not lose the head over a piece of a newer version", () => {
    expect(wornBy("baby", { head: "space-helmet" })).toEqual(["beanie"]);
  });
});
