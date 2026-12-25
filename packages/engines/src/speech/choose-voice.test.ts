import { describe, expect, it } from "vitest";
import { chooseVoice, voicesFor } from "./choose-voice.ts";

const EMMA = { id: "emma", name: "Emma", language: "en-GB" };
const AVA = { id: "ava", name: "Ava", language: "en-US" };
const DARIA = { id: "daria", name: "Daria", language: "bg-BG" };
const voices = [EMMA, AVA, DARIA];

describe("the voice for a text", () => {
  it.each([
    ["en", EMMA],
    ["en-US", AVA],
    ["EN_us", EMMA],
    ["bg", DARIA],
    ["en-AU", EMMA],
  ])(
    "for %s is one that speaks the language, of the same country if there is one",
    (language, voice) => {
      expect(chooseVoice(language, { voices })).toBe(voice);
    },
  );

  it("is the one that the reader has chosen, as long as it speaks the language", () => {
    expect(chooseVoice("en", { voices, chosenId: "ava" })).toBe(AVA);
    expect(chooseVoice("bg", { voices, chosenId: "ava" })).toBe(DARIA);
  });

  it("is none when nobody speaks it", () => {
    expect(chooseVoice("fr", { voices })).toBeUndefined();
    expect(voicesFor("", voices)).toEqual([]);
  });
});
