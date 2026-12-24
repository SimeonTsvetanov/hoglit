import { describe, expect, it } from "vitest";
import { OWN_FONT } from "./own-fonts.ts";
import { idOfPair, OWN_PAGE_COLOURS, readPairId } from "./own-page-colours.ts";

const FILE = { fingerprint: "ab", bytes: 3, style: "normal", weight: "400" };

describe("a font of the reader", () => {
  const font = { id: "ab", version: OWN_FONT.version, name: "Garamond", hasCyrillic: false };
  it("has a file at least, upright or italic", () => {
    const files = [FILE, { ...FILE, style: "italic", weight: "200 900" }];
    expect(OWN_FONT.check({ ...font, files }).ok).toBe(true);
    expect(OWN_FONT.check({ ...font, files: [] }).ok).toBe(false);
    expect(OWN_FONT.check({ ...font, files: [{ ...FILE, style: "slanted" }] }).ok).toBe(false);
  });
});

describe("the colours of the reader", () => {
  const pair = { text: "#3b2f2f", paper: "#f3e9dc" };
  it("are found again from their id", () => {
    expect(idOfPair(pair)).toBe("3b2f2f-f3e9dc");
    expect(readPairId(idOfPair(pair))).toEqual(pair);
    expect(readPairId("sepia")).toBeUndefined();
    expect(readPairId("3b2f2f-f3e9dc;")).toBeUndefined();
  });
  it("are written in one way only", () => {
    const record = { id: "x", version: OWN_PAGE_COLOURS.version, ...pair };
    expect(OWN_PAGE_COLOURS.check(record).ok).toBe(true);
    expect(OWN_PAGE_COLOURS.check({ ...record, paper: "red" }).ok).toBe(false);
  });
});
