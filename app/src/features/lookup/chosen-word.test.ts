import { expect, it } from "vitest";
import { wordIn } from "./chosen-word.ts";

it.each([
  ["rabbit", "rabbit"],
  ["“Rabbit,”", "Rabbit"],
  [" к'во? ", "к'во"],
  ["waistcoat-pocket", "waistcoat-pocket"],
  ["look forward to", "look forward to"],
  ["1.87", "1.87"],
])("finds in %j the word %j", (selected, word) => {
  expect(wordIn(selected)).toBe(word);
});

it.each(["", "—", "…!", "There was nothing so very remarkable"])("finds no word in %j", (text) => {
  expect(wordIn(text)).toBeUndefined();
});
