import { describe, expect, it } from "vitest";
import { languageOfDevice } from "./language.ts";

describe("languageOfDevice", () => {
  it.each([
    ["the exact tag", ["bg"], "bg"],
    ["a tag with a country", ["bg-BG"], "bg"],
    ["capital letters", ["BG"], "bg"],
    ["the first one we have, not the first of all", ["de-DE", "bg-BG", "en-US"], "bg"],
    ["the reader's order, not ours", ["en-GB", "bg"], "en"],
    ["English when we have none of them", ["de", "fr-CH"], "en"],
    ["English when the device names none", [], "en"],
    ["no language that only begins the same", ["bgs-PH"], "en"],
  ])("takes %s", (_, tags, language) => {
    expect(languageOfDevice(tags)).toBe(language);
  });
});
