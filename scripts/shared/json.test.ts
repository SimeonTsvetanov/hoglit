import { describe, expect, it } from "vitest";
import { isListOfTexts, isObject, parseObject } from "./json.ts";

const source = { name: "the file", nextStep: "write it again" };

describe("parseObject", () => {
  it("returns the object in the text", () => {
    expect(parseObject('{"name":"made-up"}', source)).toEqual({ name: "made-up" });
  });

  it.each([
    { name: "a broken text", text: "{", message: "the file is not JSON: write it again" },
    { name: "an empty text", text: "", message: "the file is not JSON: write it again" },
    { name: "a list", text: "[]", message: "the file is not a JSON object: write it again" },
    { name: "null", text: "null", message: "the file is not a JSON object: write it again" },
  ])("refuses $name, names the source and says what to do", ({ text, message }) => {
    expect(() => parseObject(text, source)).toThrow(message);
  });
});

describe("the shape checks", () => {
  it.each([
    { value: {}, expected: true },
    { value: [], expected: false },
    { value: null, expected: false },
    { value: "text", expected: false },
  ])("isObject($value) is $expected", ({ value, expected }) => {
    expect(isObject(value)).toBe(expected);
  });

  it.each([
    { value: [], expected: true },
    { value: ["a", "b"], expected: true },
    { value: ["a", 1], expected: false },
    { value: "a", expected: false },
  ])("isListOfTexts($value) is $expected", ({ value, expected }) => {
    expect(isListOfTexts(value)).toBe(expected);
  });
});
