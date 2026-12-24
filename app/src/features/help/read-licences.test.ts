import { expect, it } from "vitest";
import { takeApart } from "./read-licences.ts";

const LINE = "=".repeat(72);

it("finds each package with its text, and loses nothing of a file without titles", () => {
  const file = `Intro.\n\n${LINE}\na 1.0: MIT\n${LINE}\n\nOne\n====\ntwo\n\n${LINE}\nb 2: ISC\n${LINE}\n\nThree\n`;
  expect(takeApart(file)).toEqual({
    introduction: "Intro.",
    packages: [
      { title: "a 1.0: MIT", text: "One\n====\ntwo" },
      { title: "b 2: ISC", text: "Three" },
    ],
  });
  expect(takeApart("Only words.\n")).toEqual({ introduction: "Only words.", packages: [] });
});
