// The proof of docs/PLAN.md §2: every row of its table has a file that breaks it, and the check says so.
// A fixture lies in tests/structure/, where no project, lint rule or build looks. Here it is read as if it stood
// in the layer it breaks, next to the real settings of the repository.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LAYER_NAMES } from "./config.ts";
import { findFailures, makeRepository } from "./test/made-up-repository.ts";

const FIXTURES = new URL("../../tests/structure/", import.meta.url);
const SHARE = "Move the shared part to a layer both may import, or let it arrive as an argument.";

/** One per row of the table: the fixture, where it pretends to stand, and the line it must cause. */
const ROWS = [
  {
    fixture: "core-imports-platform",
    layer: "core",
    path: "packages/core/src/example.ts",
    line:
      'FAIL  layer boundaries — packages/core/src/example.ts:2 imports "@app/platform/storage": ' +
      `core may not import platform; it may import no other layer. ${SHARE}`,
  },
  {
    fixture: "platform-imports-engine",
    layer: "platform",
    path: "packages/platform/src/example.ts",
    line:
      'FAIL  layer boundaries — packages/platform/src/example.ts:2 imports "@app/engines": ' +
      `platform may not import engine; it may import core. ${SHARE}`,
  },
  {
    fixture: "engine-imports-shell",
    layer: "engine",
    path: "packages/engines/src/example.ts",
    line:
      "FAIL  layer boundaries — packages/engines/src/example.ts:2 imports " +
      '"../../../app/src/shell/layers/index.ts": ' +
      `engine may not import shell; it may import core, platform. ${SHARE}`,
  },
  {
    fixture: "shell-imports-feature",
    layer: "shell",
    path: "app/src/shell/registry/example.ts",
    line:
      "FAIL  layer boundaries — app/src/shell/registry/example.ts:3 imports " +
      '"../../features/notes/index.ts": ' +
      `shell may not import feature; it may import core, platform, engine. ${SHARE}`,
  },
  {
    // The table forbids another feature. That border lies inside one layer and is the work of T-05.
    fixture: "feature-imports-edge",
    layer: "feature",
    path: "app/src/features/notes/example.ts",
    line:
      'FAIL  layer boundaries — app/src/features/notes/example.ts:2 imports "@app/edge": ' +
      `feature may not import edge; it may import core, platform, engine, shell. ${SHARE}`,
  },
  {
    fixture: "edge-imports-platform",
    layer: "edge",
    path: "edge/src/example.ts",
    line:
      'FAIL  layer boundaries — edge/src/example.ts:2 imports "@app/platform": ' +
      `edge may not import platform; it may import core. ${SHARE}`,
  },
];

/** The message lists the doors of core, and core gets new ones all the time. Here it keeps one. */
const ONE_DOOR = {
  "packages/core/package.json": '{ "name": "@app/core", "exports": { ".": "./src/index.ts" } }',
};

/** The layer is allowed, the way into it is not. */
const DOORS = [
  {
    fixture: "engine-passes-the-door",
    path: "packages/engines/src/example.ts",
    line:
      'FAIL  package doors — packages/engines/src/example.ts:2 imports "@app/core/src/clamp.ts": ' +
      'this is the inside of @app/core, not a door. Import "@app/core"; ' +
      'a new door is a line under "exports" in packages/core/package.json.',
  },
  {
    fixture: "engine-enters-by-path",
    path: "packages/engines/src/example.ts",
    line:
      'FAIL  package doors — packages/engines/src/example.ts:2 imports "../../core/src/clamp.ts": ' +
      'the path leaves its own package and enters @app/core from behind. Import "@app/core"; ' +
      'a new door is a line under "exports" in packages/core/package.json.',
  },
];

describe("the fixtures", () => {
  it.each([...ROWS, ...DOORS])("$fixture fails with its own line", ({ fixture, path, line }) => {
    const text = readFileSync(new URL(`${fixture}.fixture.ts`, FIXTURES), "utf8");

    expect(makeRepository({ [path]: text }).sources.flatMap(({ imports }) => imports)).toHaveLength(
      1,
    );
    // The list has one line: the fixture breaks one rule and no other.
    expect(findFailures({ [path]: text, ...ONE_DOOR })).toEqual([line]);
  });

  it("cover every layer", () => {
    expect(ROWS.map(({ layer }) => layer)).toEqual(LAYER_NAMES);
  });
});
