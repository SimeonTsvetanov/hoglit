import { describe, expect, it } from "vitest";
import { findCycles } from "./import-graph.ts";
import { findFailures, findProblems } from "./test/made-up-repository.ts";

function graph(edges: Readonly<Record<string, readonly string[]>>): Map<string, Set<string>> {
  return new Map(Object.entries(edges).map(([from, to]) => [from, new Set(to)]));
}

describe("findCycles", () => {
  it.each([
    { name: "nothing", edges: {}, cycles: [] },
    { name: "a line", edges: { a: ["b"], b: ["c"], c: [] }, cycles: [] },
    {
      name: "two ways to one file",
      edges: { a: ["b", "c"], b: ["d"], c: ["d"], d: [] },
      cycles: [],
    },
    { name: "a pair", edges: { a: ["b"], b: ["a"] }, cycles: [["a", "b"]] },
    { name: "a file that imports itself", edges: { a: ["a"] }, cycles: [["a"]] },
    {
      name: "a way into a circle and out of it",
      edges: { a: ["b"], b: ["c"], c: ["out", "b"], out: [] },
      cycles: [["b", "c"]],
    },
    {
      name: "two circles apart",
      edges: { a: ["b"], b: ["a"], c: ["d"], d: ["c"] },
      cycles: [
        ["a", "b"],
        ["c", "d"],
      ],
    },
    {
      name: "two circles that share a file",
      edges: { a: ["b", "c"], b: ["a"], c: ["a"] },
      cycles: [
        ["a", "b"],
        ["a", "c"],
      ],
    },
  ])("in $name: $cycles", ({ edges, cycles }) => {
    expect(findCycles(graph(edges))).toEqual(cycles);
  });
});

describe("a circle of imports", () => {
  const a = "packages/core/src/a.ts";
  const b = "packages/core/src/b.ts";

  it("fails and shows the way round", () => {
    expect(findFailures({ [a]: 'import "./b.ts";', [b]: 'import "./a.ts";' })).toEqual([
      expect.stringContaining(`import cycles — ${a} → ${b} → ${a}`),
    ]);
  });

  it.each(["./b", "./b.js", "./b.ts"])("is seen when the file is written as %s", (address) => {
    expect(findFailures({ [a]: `import "${address}";`, [b]: 'import "./a.ts";' })).toHaveLength(1);
  });

  it("is seen when a .mts file is written as .mjs", () => {
    const door = "packages/core/src/index.ts";
    const other = "packages/core/src/other.mts";

    expect(
      findProblems({ [door]: 'import "./other.mjs";', [other]: 'import "./index.js";' }),
    ).toEqual([expect.stringContaining(`import cycles — ${door} → ${other} → ${door}`)]);
  });

  it("is none when a file only starts a worker, a program of its own", () => {
    const start = 'new Worker(new URL("./b.ts", import.meta.url));';

    expect(findFailures({ [a]: start, [b]: 'import "./a.ts";' })).toEqual([]);
  });

  it("is one also when an import waits for its use", () => {
    expect(findFailures({ [a]: 'void import("./b.ts");', [b]: 'import "./a.ts";' })).toHaveLength(
      1,
    );
  });

  it("is seen through the door of the package", () => {
    const door = "packages/core/src/index.ts";

    expect(findFailures({ [a]: 'import "@app/core";', [door]: 'import "./a";' })).toHaveLength(1);
  });

  it("is none when one import is only a type", () => {
    expect(findFailures({ [a]: 'import "./b.ts";', [b]: 'import type {} from "./a.ts";' })).toEqual(
      [],
    );
  });
});

describe("dead files", () => {
  const path = "packages/core/src/a.ts";

  it("are named, with what to do", () => {
    expect(findProblems({ [path]: "" })).toEqual([
      expect.stringMatching(
        /^WARN {2}dead files — packages\/core\/src\/a\.ts is imported by nothing/,
      ),
    ]);
  });

  it("include a file that imports only itself", () => {
    expect(findProblems({ [path]: 'import type {} from "./a.ts";' })).toHaveLength(1);
  });

  it("include a file that only its own test imports", () => {
    const test = "packages/core/src/a.test.ts";

    expect(findProblems({ [path]: "", [test]: 'import "./a.ts";' })).toEqual([
      expect.stringContaining(`dead files — ${path}`),
    ]);
  });

  it("include the door of a module nobody lists", () => {
    expect(findProblems({ "app/src/features/notes/index.ts": "" })).toHaveLength(1);
  });

  it.each([
    { name: "imported", files: { [path]: "", "packages/core/src/index.ts": 'import "./a.ts";' } },
    {
      name: "imported with a wish of Vite",
      files: { [path]: "", "packages/core/src/index.ts": 'import "./a.ts?worker";' },
    },
    {
      name: "imported by an address",
      files: {
        [path]: "",
        "packages/core/src/index.ts": 'new URL("./a.ts", import.meta.url);',
      },
    },
    {
      name: "a component written as .js",
      files: {
        "app/src/features/notes/ui/NoteCard.tsx": "",
        "app/src/main.web.ts": 'import "./features/notes/ui/NoteCard.js";',
      },
    },
    {
      name: "a component without its ending",
      files: {
        "app/src/features/notes/ui/NoteCard.tsx": "",
        "app/src/main.web.ts": 'import "./features/notes/ui/NoteCard";',
      },
    },
    {
      name: "imported as a folder",
      files: {
        "packages/core/src/a/index.ts": "",
        "packages/core/src/index.ts": 'import "./a/";',
      },
    },
    { name: "a door", files: { "packages/core/src/index.ts": "" } },
    { name: "an entry in the settings", files: { "app/src/main.web.ts": "" } },
    { name: "a test", files: { "edge/test/a.test.ts": "" } },
    { name: "the settings of a tool", files: { "vitest.config.ts": "" } },
    { name: "only types", files: { "app/src/shell/globals.d.ts": "" } },
  ])("do not include one that is $name", ({ files }) => {
    expect(findProblems(files)).toEqual([]);
  });
});
