// The rules of eslint.config.js that keep a promise of docs/PLAN.md and that a small change could switch off without
// a sound. Each text is linted as if it were the named file, which has to exist: typed lint asks its project.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it, vi } from "vitest";

// The first text waits until TypeScript has read the projects, which can take seconds on a busy computer.
vi.setConfig({ testTimeout: 30_000 });

const RULES_UNDER_TEST: ReadonlySet<string> = new Set([
  "no-restricted-globals",
  "no-restricted-imports",
  "no-restricted-properties",
  "no-restricted-syntax",
  "@typescript-eslint/no-restricted-types",
  "@typescript-eslint/triple-slash-reference",
]);
const CORE = "packages/core/src/contracts/result.ts";
const PLATFORM = "packages/platform/src/storage/index.ts";
const TOOL_CONFIG = "vitest.config.ts";

const eslint = new ESLint({
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  ruleFilter: ({ ruleId }) => RULES_UNDER_TEST.has(ruleId),
});

/** Returns the line and the rule of each finding, like `1 no-restricted-syntax`. */
async function lint(text: string, filePath: string): Promise<readonly string[]> {
  const results = await eslint.lintText(text, { filePath });
  return results.flatMap(({ messages }) =>
    messages.map(({ line, ruleId, message }) => `${String(line)} ${ruleId ?? message}`),
  );
}

describe("core only calculates", () => {
  it.each([
    "document.title;",
    'await fetch("a");',
    "globalThis.localStorage;",
    "const { fetch } = globalThis;",
    "const given = { fetch };",
    "new Image();",
    'new BroadcastChannel("a");',
    "process.env;",
    "const a = (location) => location; a(location);",
  ])("refuses %s", async (text) => {
    expect(await lint(text, CORE)).toEqual(["1 no-restricted-globals"]);
  });

  it.each(['import "node:fs";', 'import "node:test";', 'import "http";'])(
    "refuses %s",
    async (text) => {
      expect(await lint(text, CORE)).toEqual(["1 no-restricted-imports"]);
    },
  );

  it.each([
    "declare const fetch: (address: string) => Promise<unknown>;",
    "declare function fetch(address: string): Promise<unknown>;",
    "export declare let document: { title: string };",
    'void import("node:fs");',
    'void import("fs");',
  ])("refuses the way around it: %s", async (text) => {
    expect(await lint(text, CORE)).toEqual(["1 no-restricted-syntax"]);
  });

  it.each([
    "place.location;",
    "const row = { history: 3 };",
    "function open(document) { return document.title; }",
    'import { limit } from "./url.ts";',
    "Math.max(1, 2);",
    'new Intl.Segmenter("bg");',
  ])("leaves %s alone", async (text) => {
    expect(await lint(text, CORE)).toEqual([]);
  });

  it.each(["new Date();", "Date.now();", "const clock = Date;", "new Date(0).getDay();"])(
    "refuses the clock and the time zone: %s",
    async (text) => {
      expect(await lint(text, CORE)).toEqual(["1 no-restricted-globals"]);
    },
  );

  it("refuses a date that arrives as an argument, which has the same time zone", async () => {
    expect(await lint("interface Given { at: Date }", CORE)).toEqual([
      "1 @typescript-eslint/no-restricted-types",
    ]);
  });

  it.each([
    "Math.random();",
    "const { random } = Math;",
    "new Intl.DateTimeFormat().format();",
    'document["innerHTML"] = "a";',
  ])("refuses the property in %s", async (text) => {
    expect(await lint(text, CORE)).toContain("1 no-restricted-properties");
  });

  it("leaves the browser, Node, the clock and chance to the other layers", async () => {
    const text =
      'import "node:fs"; void import("node:fs"); declare const a: string; document.title;' +
      "Date.now(); type Moment = Date; Math.random(); new Intl.DateTimeFormat();";

    expect(await lint(text, PLATFORM)).toEqual([]);
  });
});

describe("comments that add types", () => {
  it.each([
    '/// <reference lib="dom" />',
    '/// <reference types="node" />',
    '/// <reference path="../a.d.ts" />',
  ])("are refused: %s", async (text) => {
    expect(await lint(text, PLATFORM)).toEqual(["1 @typescript-eslint/triple-slash-reference"]);
  });
});

describe("default exports", () => {
  it.each([CORE, PLATFORM])("are refused in %s", async (path) => {
    expect(await lint("export default 1;", path)).toEqual(["1 no-restricted-syntax"]);
  });

  it("are left to the settings of a tool, which requires one", async () => {
    expect(await lint("export default 1;", TOOL_CONFIG)).toEqual([]);
  });
});

describe("star exports", () => {
  it.each([CORE, PLATFORM, TOOL_CONFIG])("are refused in %s", async (path) => {
    const text = 'export * from "./a.ts";\nexport * as all from "./a.ts";';

    expect(await lint(text, path)).toEqual(["1 no-restricted-syntax", "2 no-restricted-syntax"]);
  });

  it("are not confused with a door that names what it gives away (PLAN §11, point 2)", async () => {
    expect(await lint('export { a } from "./a.ts";', PLATFORM)).toEqual([]);
  });
});
