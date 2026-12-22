import ts from "typescript";
import { describe, expect, it } from "vitest";
import { listImports, type ImportForm } from "./written-imports.ts";

function read(text: string): ReturnType<typeof listImports> {
  return listImports(ts.createSourceFile("a.ts", text, ts.ScriptTarget.Latest, true));
}

describe("listImports", () => {
  it.each<{ text: string; specifier: string; form: ImportForm }>([
    { text: 'import "./a.ts";', specifier: "./a.ts", form: "code" },
    { text: 'import { a } from "./a.ts";', specifier: "./a.ts", form: "code" },
    { text: "import a, * as b from './a.ts';", specifier: "./a.ts", form: "code" },
    { text: 'import { type A } from "./a.ts";', specifier: "./a.ts", form: "code" },
    { text: 'import type { A } from "./a.ts";', specifier: "./a.ts", form: "type" },
    { text: 'export { a } from "./a.ts";', specifier: "./a.ts", form: "code" },
    { text: 'export * from "./a.ts";', specifier: "./a.ts", form: "code" },
    { text: 'export type { A } from "./a.ts";', specifier: "./a.ts", form: "type" },
    { text: 'import a = require("./a.ts");', specifier: "./a.ts", form: "code" },
    { text: 'type A = import("./a.ts").A;', specifier: "./a.ts", form: "type" },
    { text: 'const a = await import("./a.ts");', specifier: "./a.ts", form: "code" },
    { text: "const a = import(`./a.ts`);", specifier: "./a.ts", form: "code" },
    { text: 'const a = require("./a.ts");', specifier: "./a.ts", form: "code" },
    { text: 'import.meta.resolve("./a.ts");', specifier: "./a.ts", form: "code" },
    { text: 'import.meta.glob("./*.ts");', specifier: "./*.ts", form: "code" },
    { text: 'new URL("./a.ts", import.meta.url);', specifier: "./a.ts", form: "address" },
    { text: 'new URL("a.ts", import.meta.url);', specifier: "./a.ts", form: "address" },
    { text: "import(`./${name}.ts`);", specifier: "`./${name}.ts`", form: "computed" },
    { text: 'import("./a" + ".ts");', specifier: '"./a" + ".ts"', form: "computed" },
    { text: 'import.meta.glob("./*.ts", { eager: true });', specifier: "./*.ts", form: "code" },
    {
      text: 'import.meta.glob("./*.ts", { base: "../b" });',
      specifier: '{ base: "../b" }',
      form: "computed",
    },
    { text: 'import.meta.glob("./*.ts", options);', specifier: "options", form: "computed" },
    { text: 'import.meta.glob("./*.ts", { ...a });', specifier: "{ ...a }", form: "computed" },
    {
      text: 'import.meta.glob("./*.ts", { "base": "../b" });',
      specifier: '{ "base": "../b" }',
      form: "computed",
    },
    { text: "import.meta.glob(names);", specifier: "names", form: "computed" },
    { text: "new URL(name, import.meta.url);", specifier: "name", form: "computed" },
  ])("reads $text", ({ text, specifier, form }) => {
    expect(read(text)).toEqual([{ specifier, form, line: 1 }]);
  });

  it.each([
    '// import "./a.ts";',
    '/* import "./a.ts"; */',
    `const text = 'import "./a.ts"';`,
    "export const a = 1;",
    'new URL("./a.ts", base);',
    'new URL("https://example.org");',
    'new Row("./a.ts", import.meta.url);',
    'load.import("./a.ts");',
    "import.meta.env.MODE;",
  ])("finds nothing in %s", (text) => {
    expect(read(text)).toEqual([]);
  });

  it("reads every pattern of a list, without the ones that take files away", () => {
    const text = 'import.meta.glob(["./a/*.ts", "!./a/b.ts", "./c/*.ts"]);';

    expect(read(text).map(({ specifier }) => specifier)).toEqual(["./a/*.ts", "./c/*.ts"]);
  });

  it("gives the line on which the name of the other file stands", () => {
    expect(read('// first line\nimport {\n  a,\n} from "./a.ts";\n')[0]?.line).toBe(4);
  });
});
