// What a reader reads in the list of voices.
import type { Voice } from "@app/platform/voice";
import { describe, expect, it } from "vitest";
import { nameLanguage, nameVoices } from "./name-voices.ts";

const voice = (name: string, language: string): Voice => ({ id: name, name, language });
const words = { language: "en", nameOf: (number: number) => `Voice ${String(number)}` };

describe("the names of the voices", () => {
  it("are their own when a person gave them", () => {
    expect(nameVoices([voice("Daria", "bg-BG")], words)).toEqual(["Daria"]);
  });

  it("are numbers where the device has only a code, within each country", () => {
    const voices = [
      voice("en-gb-x-gba-local", "en-GB"),
      voice("en-gb-x-rjs-local", "en-GB"),
      voice("en-us-x-tpf-local", "en-US"),
    ];
    expect(nameVoices(voices, words)).toEqual([
      "United Kingdom · Voice 1",
      "United Kingdom · Voice 2",
      "United States · Voice 1",
    ]);
  });

  it("name no country when the device names a language that is none", () => {
    expect(nameVoices([voice("Robot", "*")], words)).toEqual(["Robot"]);
  });
});

describe("the name of a language", () => {
  it.each([
    ["bg-BG", "bg", "български"],
    ["en", "bg", "английски"],
    ["bg", "en", "Bulgarian"],
    ["und", "en", undefined],
    ["", "en", undefined],
    ["no language", "en", undefined],
  ])("%s is in %s: %s", (tag, inLanguage, name) => {
    expect(nameLanguage(tag, inLanguage)).toBe(name);
  });
});
