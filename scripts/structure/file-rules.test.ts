import { describe, expect, it } from "vitest";
import { documentLength } from "./file-rules.ts";
import { findFailures, findProblems, makeRepository } from "./test/made-up-repository.ts";

/** A module with a door, as docs/PLAN.md §3 draws it. */
it("nothing objects to the door of a module (PLAN §11, point 2)", () => {
  const files = {
    "app/src/main.web.ts": 'import { notes } from "./features/notes/index.ts";',
    "app/src/features/notes/index.ts": 'export { notes } from "./manifest.ts";',
    "app/src/features/notes/manifest.ts": "export const notes = 1;",
  };

  expect(findProblems(files)).toEqual([]);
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
    expect(findFailures({ [path]: "" })).toEqual([
      expect.stringContaining(`a layer for every file — ${path} belongs to no layer`),
    ]);
  });
});

describe("test code", () => {
  it("never ships", () => {
    const files = {
      "packages/core/src/index.ts": 'import "./a.test.ts";',
      "packages/core/src/a.test.ts": "",
    };

    expect(findFailures(files)).toEqual([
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

    expect(findFailures(files)).toEqual([
      expect.stringContaining(`packages/core/src/${name} is test code`),
    ]);
  });

  it("may use other test code", () => {
    const files = { "edge/test/a.test.ts": 'import "./shared.ts";', "edge/test/shared.ts": "" };

    expect(findProblems(files)).toEqual([]);
  });
});

describe("deep paths", () => {
  it("are too far inside one layer", () => {
    const files = { "packages/core/src/a/b/c/d.test.ts": 'import "../../../e.ts";' };

    expect(findProblems(files)).toEqual([expect.stringMatching(/^WARN {2}deep paths — .*d\.test/)]);
  });

  it("are only those of three folders", () => {
    expect(findProblems({ "packages/core/src/a/b/c.test.ts": 'import "../../e.ts";' })).toEqual([]);
  });

  it("are free in a test outside the layers", () => {
    expect(findProblems({ "tests/a/b/c/d.test.ts": 'import "../../../e.ts";' })).toEqual([]);
  });

  it("are right for a component that uses the shell", () => {
    const files = {
      "app/src/main.web.ts": 'import "./features/notes/ui/NoteCard.tsx";',
      "app/src/features/notes/ui/NoteCard.tsx": 'import "../../../shell/look/index.ts";',
    };

    expect(findProblems(files)).toEqual([]);
  });
});

describe("file names", () => {
  it.each(["scripts/Tool.test.ts", "scripts/my_tool.test.ts", "scripts/Tools/a.test.ts"])(
    "warns about %s",
    (path) => {
      expect(findProblems({ [path]: "" })).toEqual([
        expect.stringContaining(`file names — ${path}`),
      ]);
    },
  );
});

describe("document length", () => {
  const files = { "app/src/main.web.ts": "" };

  it("refuses a document that has grown", () => {
    expect(findFailures({ ...files, "STATUS.md": "line\n".repeat(31) })).toEqual([
      expect.stringContaining("STATUS.md has 31 lines, at most 30 are allowed"),
    ]);
  });

  it("holds each document to its own limit", () => {
    expect(findFailures({ ...files, "AGENTS.md": "line\n".repeat(60) })).toEqual([]);
    expect(findFailures({ ...files, "AGENTS.md": "line\n".repeat(61) })).toEqual([
      expect.stringContaining("AGENTS.md has 61 lines, at most 60 are allowed"),
    ]);
  });

  it("misses a document that is not there", () => {
    const { config, ...repository } = makeRepository(files);
    const documents = new Map([["docs/TOUR.md", 100]]);

    expect(documentLength.find({ ...repository, config: { ...config, documents } })).toEqual([
      expect.stringContaining("docs/TOUR.md is missing"),
    ]);
  });

  it("counts the last line once, with or without an empty line after it", () => {
    expect(findFailures({ ...files, "STATUS.md": "line\n".repeat(30) })).toEqual([]);
  });
});
