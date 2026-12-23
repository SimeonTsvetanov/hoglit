import { describe, expect, it } from "vitest";
import { documentLength } from "./file-rules.ts";
import {
  findBrokenRules,
  findFailuresExceptDeadFiles,
  findFailures,
  makeModule,
  makeRepository,
} from "./test/made-up-repository.ts";

const NOTES = makeModule("app/src/features/notes", "feature.notes", ["shell.look"]);
const START = { "app/src/main.web.ts": 'import "./features/notes/index.ts";' };

/** A module with a door, as docs/PLAN.md §3 draws it. */
it("nothing objects to the door of a module (PLAN §11, point 2)", () => {
  const files = { ...START, ...NOTES };

  expect(findFailures(files)).toEqual([]);
});

describe("a layer for every file", () => {
  it.each([
    "app/src/helper.ts",
    "packages/core-extra/src/index.ts",
    "scripts-extra/a.ts",
    "tool.cts",
    "tool.jsx",
    "tool.ts",
  ])("refuses %s, which lies between the layers", (path) => {
    expect(findFailuresExceptDeadFiles({ [path]: "" })).toEqual([
      expect.stringContaining(`a layer for every file — ${path} belongs to no layer`),
    ]);
  });
});

describe("kits", () => {
  const at = (path: string): Readonly<Record<string, string>> => ({
    ...makeModule("packages/platform/src/window", "platform.window"),
    "packages/platform/package.json": `{ "name": "@app/platform", "exports": { "./window/kit": "./${path}" } }`,
    [`packages/platform/${path}`]: "",
  });

  it("lie in a folder of tests", () => {
    expect(findFailuresExceptDeadFiles(at("src/window/test/kit.ts"))).toEqual([]);
  });

  it("are refused elsewhere", () => {
    expect(findFailuresExceptDeadFiles(at("src/window/kit.ts"))).toEqual([
      "FAIL  kits — packages/platform/src/window/kit.ts is a kit, which only tests use. Move it into " +
        'packages/platform/src/window/test/ and change its line under "exports" in the package.json.',
    ]);
  });

  it("are known without a module in front of the name", () => {
    const files = {
      "packages/engines/package.json":
        '{ "name": "@app/engines", "exports": { "./kit": "./src/kit.ts" } }',
      "packages/engines/src/kit.ts": "",
    };

    expect(findBrokenRules(files)).toContain("kits");
  });

  it.each(["kit-list", "toolkit"])("are not confused with %s", (name) => {
    const files = {
      ...makeModule("packages/platform/src/window", "platform.window"),
      "packages/platform/package.json": `{ "name": "@app/platform", "exports": { "./window/${name}": "./src/window/${name}.ts" } }`,
      [`packages/platform/src/window/${name}.ts`]: "",
    };

    expect(findBrokenRules(files)).toEqual([]);
  });

  it.each(["app/src/main.web.ts", "app/src/start-app.ts"])("never ship with %s", (path) => {
    const files = { ...at("src/window/test/kit.ts"), [path]: 'import "@app/platform/window/kit";' };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("test/kit.ts is test code"),
    ]);
  });
});

describe("test code", () => {
  it("never ships", () => {
    const files = {
      "packages/core/src/index.ts": 'import "./a.test.ts";',
      "packages/core/src/a.test.ts": "",
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("packages/core/src/a.test.ts is test code"),
    ]);
  });

  it.each([
    "a.test.ts",
    "a.test.js",
    "a.spec.tsx",
    "a.fixture.ts",
    "test/a.ts",
    "tests/a.ts",
    "e2e/a.ts",
    "test/books.json",
  ])("is recognised by its name or its folder: %s", (name) => {
    const files = {
      "packages/core/src/index.ts": `import "./${name}";`,
      [`packages/core/src/${name}`]: "",
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining(`packages/core/src/${name} is test code`),
    ]);
  });

  it("is also the sample shelf", () => {
    const files = { "packages/core/src/index.ts": 'import { readBook } from "@app/samples";' };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("samples/src/index.ts is test code"),
    ]);
  });

  it("may be used by the settings of a tool, which do not ship", () => {
    const files = { "vitest.config.ts": 'import "./tests/ports.ts";', "tests/ports.ts": "" };

    expect(findFailuresExceptDeadFiles(files)).toEqual([]);
  });

  it("may use other test code", () => {
    const files = { "edge/test/a.test.ts": 'import "./shared.ts";', "edge/test/shared.ts": "" };

    expect(findFailures(files)).toEqual([]);
  });
});

describe("deep paths", () => {
  it("are too far inside one layer", () => {
    const files = { "packages/core/src/a/b/c/d.test.ts": 'import "../../../e.ts";' };

    expect(findFailures(files)).toEqual([expect.stringMatching(/^FAIL {2}deep paths — .*d\.test/)]);
  });

  it("are only those of three folders", () => {
    expect(findFailures({ "packages/core/src/a/b/c.test.ts": 'import "../../e.ts";' })).toEqual([]);
  });

  it("are free in a test outside the layers", () => {
    expect(findFailures({ "tests/a/b/c/d.test.ts": 'import "../../../e.ts";' })).toEqual([]);
  });

  it("are right for a component that uses the shell", () => {
    const files = {
      ...START,
      ...NOTES,
      ...makeModule("app/src/shell/look", "shell.look"),
      "app/src/features/notes/index.ts": 'import "./module.ts"; import "./ui/NoteCard.tsx";',
      "app/src/features/notes/ui/NoteCard.tsx": 'import "../../../shell/look/index.ts";',
    };

    expect(findFailures(files)).toEqual([]);
  });
});

describe("file names", () => {
  it.each(["scripts/Tool.test.ts", "scripts/my_tool.test.ts", "scripts/Tools/a.test.ts"])(
    "refuses %s",
    (path) => {
      expect(findFailures({ [path]: "" })).toEqual([
        expect.stringContaining(`file names — ${path}`),
      ]);
    },
  );
});

describe("document length", () => {
  const files = { "app/src/main.web.ts": "" };

  it("refuses a document that has grown", () => {
    expect(findFailuresExceptDeadFiles({ ...files, "STATUS.md": "line\n".repeat(31) })).toEqual([
      expect.stringContaining("STATUS.md has 31 lines, at most 30 are allowed"),
    ]);
  });

  it("holds each document to its own limit", () => {
    expect(findFailuresExceptDeadFiles({ ...files, "AGENTS.md": "line\n".repeat(60) })).toEqual([]);
    expect(findFailuresExceptDeadFiles({ ...files, "AGENTS.md": "line\n".repeat(61) })).toEqual([
      expect.stringContaining("AGENTS.md has 61 lines, at most 60 are allowed"),
    ]);
  });

  it("misses a document that is not there", () => {
    const { config, ...repository } = makeRepository(files);
    const documents = new Map([["docs/GONE.md", 100]]);

    expect(documentLength.find({ ...repository, config: { ...config, documents } })).toEqual([
      { file: "docs/GONE.md", text: expect.stringContaining("docs/GONE.md is missing") as string },
    ]);
  });

  it("counts the last line once, with or without an empty line after it", () => {
    expect(findFailuresExceptDeadFiles({ ...files, "STATUS.md": "line\n".repeat(30) })).toEqual([]);
  });
});
