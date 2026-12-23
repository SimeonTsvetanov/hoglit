import { describe, expect, it } from "vitest";
import { checkName, toCamelCase, toPascalCase } from "./names.ts";

describe("checkName", () => {
  it.each(["notes", "add-word", "fb2", "indexed-db", "a-1"])("accepts %s", (name) => {
    expect(checkName(name)).toBe(name);
  });

  it.each([
    "",
    "Notes",
    "2nd",
    "add_word",
    "add--word",
    "-word",
    "word-",
    "a.b",
    "../a",
    "a/b",
    "дума",
    "a\nb",
  ])('refuses "%s" and shows how a name is written', (name) => {
    expect(() => checkName(name)).toThrow(/cannot be the name of a file here: .* like add-word\.$/);
  });
});

describe("the names made from a name", () => {
  it.each([
    ["feature.notes", "featureNotes", "FeatureNotes"],
    ["add-word", "addWord", "AddWord"],
    ["fb2", "fb2", "Fb2"],
    ["a-1", "a1", "A1"],
  ])("turn %s into %s and %s", (name, camel, pascal) => {
    expect(toCamelCase(name)).toBe(camel);
    expect(toPascalCase(name)).toBe(pascal);
  });
});
