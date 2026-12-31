// What a reader hears of the things that a book writes in short. The expected sounds are those of the original (licence.txt).
import { describe, expect, it } from "vitest";
import { createSmallLists } from "../test/small-lists.ts";
import { createTextReader } from "./read-text.ts";
import { takeStresses } from "./stress-model.ts";

const read = createTextReader(createSmallLists());

/** Reads a text as if the model had chosen the first vowel of every word that it is asked about. */
function soundsOf(text: string): readonly string[] {
  const { questions, finish } = read(text);
  for (const question of questions) {
    const { words, mostVowels } = question;
    const answer = new Float32Array(words.length * mostVowels);
    for (const [at] of words.entries()) answer[at * mostVowels] = 1;
    takeStresses(question, answer);
  }
  return finish().map(({ sounds }) => sounds);
}

describe("a sentence on its way to the voice", () => {
  it.each([
    ["a date", "На 24.05.2026 г.", /^na dvˈajsɛt i ʧɛtvˈɤrti mˈaj dvˈɛ xˈilʲadi dvˈajsɛt i ʃˈɛsta/],
    ["the gender of a number", "3 момчета и 2 момичета.", /^trˈi .* i dvˈɛ /],
    ["an hour", "В 9:30 ч.", /dˈɛvɛt ʧˈasa i trˈijsɛt minˈuti/],
    ["a unit", "на 15 км от Русе.", /pɛtnˈajsɛt kiɫɔmˈɛtra/],
    ["money", "за 7,20 лв.", /sˈɛdɛm lˈɛva i dvˈajsɛt stˈɔtinki/],
    ["Roman numbers", "XIX век, глава IV.", /^dɛvɛtnˈajsti vˈɛk, .* ʧɛtvˈɤrta/],
    ["capitals", "Гледам БНТ.", /bɛ nɛ tˈɛ/],
    ["an English word from the list", "стар house.", /xˈaus/],
    ["degrees below zero", "Беше -5 градуса.", /mˈinus pˈɛt ɡrˈadusa/],
    ["a letter alone", "Б.", /^bɛ/],
  ])("says %s in words", (_, text, sounds) => {
    expect(soundsOf(text).join(" ")).toMatch(sounds);
  });

  it("does not take the dash of somebody who speaks for a minus", () => {
    expect(soundsOf("-5 лева ли каза?").join(" ")).not.toContain("minus");
  });

  it("keeps a stress that the book has marked", () => {
    expect(soundsOf("вълна\u0300")).toEqual([expect.stringContaining("vɤɫnˈa")]);
    expect(soundsOf("въ\u0300лна")).toEqual([expect.stringContaining("vˈɤɫna")]);
  });

  it("reads a word with a Latin letter among its own", () => {
    expect(soundsOf("к\u00f2ла")).toEqual(soundsOf("ко\u0300ла"));
  });

  it("cuts a long sentence at a breath, so that the first words come soon", () => {
    const long = `${"Едно изречение за морето и вятъра, ".repeat(12)}което свършва.`;
    const parts = soundsOf(long);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join(" ").match(/izrɛʧ/gu)).toHaveLength(12);
  });

  it("is silent for longer behind a question than behind a full stop", () => {
    const pauseOf = (text: string): number => read(text).finish().at(-1)?.pause ?? 0;
    expect(pauseOf("Къде отиде старият капитан?")).toBeGreaterThan(
      pauseOf("Тук отиде старият капитан."),
    );
  });
});
