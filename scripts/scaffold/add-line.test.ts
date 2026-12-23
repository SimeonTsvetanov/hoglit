// The lines are added to made-up files; that the result fits this repository is shown in commands.test.ts.
import { describe, expect, it } from "vitest";
import { addDoor, addImport, addItem, addToCard, addToList } from "./add-line.ts";
import { madeUpFiles } from "./test/made-up-files.ts";

/** Takes the line breaks out: where they stand is the work of Prettier. */
const flat = (text: string): string => text.replace(/\s+/g, " ").trim();

const file = (text: string): { path: string; text: string } => ({ path: "a.ts", text });

describe("addItem", () => {
  const addC = (text: string): string =>
    flat(addItem(file(text), { list: "LIST", item: "c", isBefore: (existing) => existing < "c" }));

  it.each([
    ["an empty list", "const LIST = [];", "const LIST = [ c,];"],
    ["the end", "const LIST = [a, b];", "const LIST = [a, b, c];"],
    ["the end, after a last comma", "const LIST = [a, b,];", "const LIST = [a, b, c,];"],
    ["the middle", "const LIST = [a, d];", "const LIST = [a, c, d];"],
    ["the start", "const LIST = [d, e];", "const LIST = [ c,d, e];"],
    ["a list nobody sorted", "const LIST = [z, b, a, y];", "const LIST = [z, b, a, c, y];"],
    [
      "a list with a type",
      "export const LIST: readonly T[] = [a];",
      "export const LIST: readonly T[] = [a, c];",
    ],
    [
      "a checked list",
      "const LIST = [a] as const satisfies T;",
      "const LIST = [a, c] as const satisfies T;",
    ],
    ["an object", "const LIST = { a: 1 };", "const LIST = { a: 1, c };"],
    [
      "the right one of two lists",
      "const L = [a]; const LIST = [b];",
      "const L = [a]; const LIST = [b, c];",
    ],
  ])("adds to %s", (_place, before, after) => {
    expect(addC(before)).toBe(after);
  });

  it("leaves every comment with the item it was written for", () => {
    const text = `const LIST = [
      // the first group
      a, // about a
      // the second group
      d, // about d
    ];`;
    expect(addItem(file(text), { list: "LIST", item: "c", isBefore: (it) => it < "c" })).toBe(
      `const LIST = [
      // the first group
      a, // about a
c,
      // the second group
      d, // about d
    ];`,
    );
    expect(addItem(file("const LIST = [\na // about a\n];"), { list: "LIST", item: "c" })).toBe(
      "const LIST = [\na, // about a\nc\n];",
    );
  });

  it.each([
    [
      "the item before it when it ends the line",
      "a, /* about a */\n  d,",
      "a, /* about a */\nc,\n  d,",
    ],
    ["the item behind it on its line", "a, /* about d */ d,", "a,\nc, /* about d */ d,"],
    [
      "the item before it, one of two",
      "a, /* about */ // a\n  d,",
      "a, /* about */ // a\nc,\n  d,",
    ],
  ])("leaves a comment with %s", (_whose, before, after) => {
    const text = `const LIST = [\n  ${before}\n];`;
    expect(addItem(file(text), { list: "LIST", item: "c", isBefore: (it) => it < "c" })).toBe(
      `const LIST = [\n  ${after}\n];`,
    );
  });

  it.each([
    "const OTHER = [a];",
    "// const LIST = [a];",
    "const LIST = [a].concat(b);",
    "const LIST = read();",
  ])("refuses %s and says what to write", (text) => {
    expect(() => addC(text)).toThrow(
      "a.ts has no `const LIST` that is written out as a list, so nothing can be added to it. " +
        "Write it as `const LIST = […]` again, or add this by hand: c",
    );
  });

  it("refuses an item that is there", () => {
    expect(() => addC("const LIST = [a, c];")).toThrow(
      "a.ts has c in LIST already. Remove it, or choose another name. Nothing was written.",
    );
  });

  it("refuses a property whose key is there, whatever its value is", () => {
    const text = 'const LIST = { "/a": { reader: "ana" } };';
    const added = { list: "LIST", key: '"/a"', item: '"/a": { reader: "boris" }' };
    expect(() => addItem(file(text), added)).toThrow('a.ts has "/a" in LIST already.');
  });
});

describe("addImport", () => {
  const add = (text: string): string =>
    addImport(file(text), { names: "{ n }", address: "./n.ts" });

  it("goes after the last address that comes before it, and leaves the comment there alone", () => {
    const text = [
      "// About this file.",
      'import { z } from "zod/mini";',
      'import { a } from "./a.ts"; // about a',
      'import { o } from "./o.ts";',
      "",
      "a(o, z);",
    ];
    expect(add(text.join("\n"))).toBe(
      [...text.slice(0, 3), 'import { n } from "./n.ts";', ...text.slice(3)].join("\n"),
    );
  });

  it("goes first when every address comes after it, below the comment about the file", () => {
    expect(add('// About this file.\nimport { o } from "./o.ts";')).toBe(
      '// About this file.\nimport { n } from "./n.ts";\nimport { o } from "./o.ts";',
    );
  });

  it("puts a package before our own files, whatever their addresses are", () => {
    const own = 'import { a } from "../a.ts";';
    expect(addImport(file(own), { names: "* as z", address: "zod/mini" })).toBe(
      `import * as z from "zod/mini";\n${own}`,
    );
  });

  it("refuses a file without an import", () => {
    expect(() => add("const a = 1;")).toThrow(
      'a.ts has no import to put another one beside. Add by hand: import { n } from "./n.ts";',
    );
  });
});

describe("addToList", () => {
  it("adds the item and its import to one file, and names the file", () => {
    const files = madeUpFiles({ "b/list.ts": 'import { a } from "./a.ts";\nconst LIST = [a];' });
    const added = { list: "LIST", item: "n", names: "{ n }", address: "./n.ts" };
    expect(addToList(files, { path: "b/list.ts", ...added })).toEqual({
      "b/list.ts":
        'import { a } from "./a.ts";\nimport { n } from "./n.ts";\nconst LIST = [a,\nn];',
    });
  });
});

describe("addDoor", () => {
  const add = (text: string): unknown =>
    JSON.parse(addDoor({ path: "package.json", text }, { name: "./n", file: "./src/n.ts" }));

  it("keeps everything else, and the doors in the order of the alphabet", () => {
    const doors = { ".": "./src/index.ts", "./a": "./src/a.ts", "./o": "./src/o.ts" };
    const manifest = { name: "@app/a", exports: doors, dependencies: { zod: "1.0.0" } };
    const changed = add(JSON.stringify(manifest));
    expect(changed).toEqual({ ...manifest, exports: { ...doors, "./n": "./src/n.ts" } });
    expect(JSON.stringify(changed)).toContain('"./a":"./src/a.ts","./n":"./src/n.ts","./o"');
  });

  it.each([
    [
      "a door that is there",
      '{"exports":{"./n":"./other.ts"}}',
      'package.json has a door "./n" already. Remove it when nothing is behind it, or choose another name.',
    ],
    [
      "a package without doors",
      "{}",
      'package.json has no list of doors under "exports": repair it',
    ],
    ["a text that is not JSON", "{", "package.json is not JSON: repair it"],
  ])("refuses %s", (_what, text, message) => {
    expect(() => add(text)).toThrow(message);
  });
});

describe("addToCard", () => {
  const add = (text: string): string => addToCard(file(text), "Switches", "New.");

  it.each([
    ["in the middle", "## Switches\nOld.\n\n## Data\n", "## Switches\nOld.\nNew.\n\n## Data\n"],
    ["at the end", "## Data\n\n## Switches\nOld.\n", "## Data\n\n## Switches\nOld.\nNew.\n"],
    ["with no text yet", "## Switches\n\n## Data\n", "## Switches\nNew.\n\n## Data\n"],
  ])("adds the line to a part %s", (_, before, after) => {
    expect(add(before)).toBe(after);
  });

  it("refuses a card without the part, also when a text only begins like it", () => {
    expect(() => add("## Switches of old\nNone.\n")).toThrow('a.ts has no "## Switches"');
  });
});
