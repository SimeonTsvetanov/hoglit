import { describe, expect, it } from "vitest";
import { removeDoors, removeImport, removeItems } from "./remove-line.ts";

const file = (text: string): { path: string; text: string } => ({ path: "a.ts", text });

describe("removeItems", () => {
  it.each([
    ["the start", "const LIST = [b, a, c];", "const LIST = [ a, c];"],
    ["the middle", "const LIST = [a, b, c];", "const LIST = [a, c];"],
    ["the end", "const LIST = [a, b];", "const LIST = [a,];"],
    ["the end, with a last comma", "const LIST = [a, b,];", "const LIST = [a,];"],
    ["a list of one", "const LIST = [b];", "const LIST = [];"],
    ["two places", "const LIST = [b, a, b];", "const LIST = [ a,];"],
    [
      "a list with comments",
      "const LIST = [\n  a, // about a, not b\n  b,\n  c,\n];",
      "const LIST = [\n  a,\n  c,\n];",
    ],
    ["the rows of a table", 'const LIST = { a: "x", c: b };', 'const LIST = { a: "x", };'],
  ])("takes an item from %s", (_place, before, after) => {
    expect(removeItems(file(before), { list: "LIST", value: "b" })).toBe(after);
  });

  it("changes nothing when the value is only a key, a part of another item, or in a comment", () => {
    const text = "const LIST = { b: a, c: bb /* b */ };";
    expect(removeItems(file(text), { list: "LIST", value: "b" })).toBe(text);
  });

  it("refuses a file without the list and says what to do", () => {
    expect(() => removeItems(file("const OTHER = [b];"), { list: "LIST", value: "b" })).toThrow(
      "a.ts has no `const LIST` that is written out, so no line can be taken out of it. Write it out",
    );
  });
});

describe("removeImport", () => {
  it("takes out the import that brings the name, also over several lines", () => {
    const others = 'import type { A } from "a";\nimport { c } from "./b.ts";\n';
    expect(removeImport(file(`${others}import {\n  b,\n} from "./x.ts";\nc();`), "b")).toBe(
      `${others.trimEnd()}\nc();`,
    );
  });

  it("refuses when no import brings the name", () => {
    expect(() =>
      removeImport(file('import b from "b";\nimport { c as d } from "c";'), "b"),
    ).toThrow('a.ts has no `import { b } from "…"`');
  });
});

describe("removeDoors", () => {
  it("takes out the doors of the module and of nothing else", () => {
    const doors = { "./net": "1", "./net/web": "2", "./network": "3", "./storage/net": "4" };
    const text = JSON.stringify({ name: "a", exports: doors });
    expect(JSON.parse(removeDoors(file(text), "net"))).toEqual({
      name: "a",
      exports: { "./network": "3", "./storage/net": "4" },
    });
  });

  it("refuses a package without doors", () => {
    expect(() => removeDoors(file("{}"), "net")).toThrow('has no list of doors under "exports"');
  });
});
