// The proof of docs/PLAN.md §2 to §4: every row of the table, and every rule between modules that one import can break,
// has a file that breaks it, and the check says so. Kits and manifests are about where a file lies, so made-up
// repositories break them: file-rules.test.ts and manifest-rule.test.ts.
// A fixture lies in tests/structure/, where no project, lint rule or build looks. Here it is read as if it stood
// in the layer it breaks, next to the real settings of the repository.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LAYER_NAMES } from "./config.ts";
import {
  changeSettings,
  findFailuresExceptDeadFiles,
  makeModule,
  makeRepository,
} from "./test/made-up-repository.ts";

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
    // The table also forbids another feature: see feature-imports-feature below.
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
      'FAIL  layer boundaries — edge/src/example.ts:2 imports "@app/platform/storage": ' +
      `edge may not import platform; it may import core. ${SHARE}`,
  },
];

/** Where the copied engine lies, and the one part of the zip package that is open. */
const COPY = "packages/engines/src/vendor/foliate-js";
const ZIP_READER = "@zip.js/zip.js/lib/zip-core-native.js";

/** What the fixtures stand among: the modules they are in and reach for, and settings that a later task cannot change. */
const SURROUNDINGS = {
  ...makeModule("packages/platform/src/storage", "platform.storage", ["core.contracts"]),
  ...makeModule("app/src/shell/registry", "shell.registry", ["shell.look"]),
  ...makeModule("app/src/shell/look", "shell.look", ["core.contracts"]),
  ...makeModule("app/src/features/stats", "feature.stats", ["platform.storage"]),
  ...makeModule("app/src/features/notes", "feature.notes", ["platform.storage"]),
  // Two messages list what is allowed.
  "packages/core/package.json":
    '{ "name": "@app/core", "exports": { "./contracts": "./src/contracts/index.ts" } }',
  "structure.config.json": changeSettings({
    libraries: {
      zod: ["packages/core", "app/src"],
      [ZIP_READER]: ["packages/engines/src/formats/epub"],
      [`${COPY}/epub.js`]: ["packages/engines/src/formats/epub"],
      [`${COPY}/paginator.js`]: ["packages/engines/src/pages"],
    },
  }),
};

/** The layer is allowed, the way into it is not. */
const DOORS = [
  {
    fixture: "engine-passes-the-door",
    path: "packages/engines/src/example.ts",
    line:
      'FAIL  package doors — packages/engines/src/example.ts:2 imports "@app/core/src/contracts/internal-id.ts": ' +
      'this is the inside of @app/core, not a door. Import "@app/core/contracts"; ' +
      'a new door is a line under "exports" in packages/core/package.json.',
  },
  {
    fixture: "engine-enters-by-path",
    path: "packages/engines/src/example.ts",
    line:
      'FAIL  package doors — packages/engines/src/example.ts:2 imports "../../core/src/contracts/internal-id.ts": ' +
      'the path leaves its own package and enters @app/core from behind. Import "@app/core/contracts"; ' +
      'a new door is a line under "exports" in packages/core/package.json.',
  },
];

/** Between modules: the layers and the packages allow all of these. */
const MODULES = [
  {
    fixture: "shell-passes-a-module-door",
    path: "app/src/shell/registry/example.ts",
    line:
      'FAIL  module doors — app/src/shell/registry/example.ts:2 imports "../look/tokens.ts": this is the inside of ' +
      "shell.look. Import its door, app/src/shell/look/index.ts, and export there what others may use.",
  },
  {
    fixture: "feature-imports-feature",
    path: "app/src/features/notes/example.ts",
    line:
      'FAIL  separate features — app/src/features/notes/example.ts:2 imports "../stats/index.ts": ' +
      "a feature never imports another feature, because each has to work when the other is deleted. " +
      "Send an event, or move the shared part to the shell.",
  },
  {
    fixture: "feature-hides-a-need",
    path: "app/src/features/notes/example.ts",
    line:
      'FAIL  needs — app/src/features/notes/example.ts:2 imports "../../shell/look/index.ts": ' +
      'feature.notes does not name shell.look as a need. Add it to "needs" in app/src/features/notes/module.ts, ' +
      "or do without it.",
  },
  {
    fixture: "feature-chooses-a-body",
    path: "app/src/features/notes/example.ts",
    line:
      'FAIL  bodies — app/src/features/notes/example.ts:2 imports "@app/platform/storage/memory": ' +
      "packages/platform/src/storage/memory.ts is a body, which only app/src/main.*.ts chooses. " +
      "Import the port from the door of its module and ask for the body with context.bodyOf.",
  },
  {
    fixture: "engine-imports-a-library",
    path: "packages/engines/src/example.ts",
    line:
      'FAIL  host folders — packages/engines/src/example.ts:2 imports "zod/mini": ' +
      "only packages/core, app/src may import zod. Use what is offered there, or add what is missing there. " +
      "When the library is part of the language of this layer too (docs/PLAN.md §4), add the folder under " +
      '"libraries" in structure.config.json.',
  },
];

const WRAP =
  "Use what is offered there, or add what is missing there. When the library is part of the language of this layer too " +
  '(docs/PLAN.md §4), add the folder under "libraries" in structure.config.json.';

/** The host folders of the copied engine and of the zip reader (`docs/STACK.md`, "Copied libraries"). */
const COPIED = [
  {
    fixture: "engine-imports-the-paginator",
    path: "packages/engines/src/formats/epub/example.ts",
    line:
      "FAIL  host folders — packages/engines/src/formats/epub/example.ts:2 imports " +
      `"../../vendor/foliate-js/paginator.js": only packages/engines/src/pages may import ${COPY}/paginator.js. ${WRAP}`,
  },
  {
    fixture: "engine-imports-the-epub-reader",
    path: "packages/engines/src/pages/example.ts",
    line:
      'FAIL  host folders — packages/engines/src/pages/example.ts:2 imports "../vendor/foliate-js/epub.js": ' +
      `only packages/engines/src/formats/epub may import ${COPY}/epub.js. ${WRAP}`,
  },
  {
    fixture: "engine-imports-the-zip-reader",
    path: "packages/engines/src/formats/comic/example.ts",
    line:
      `FAIL  host folders — packages/engines/src/formats/comic/example.ts:2 imports "${ZIP_READER}": ` +
      `only packages/engines/src/formats/epub may import ${ZIP_READER}. ${WRAP}`,
  },
  {
    fixture: "engine-imports-the-whole-zip-package",
    path: "packages/engines/src/formats/epub/example.ts",
    line:
      'FAIL  host folders — packages/engines/src/formats/epub/example.ts:2 imports "@zip.js/zip.js": ' +
      `only these parts of the library may be imported, each in its own folder: ${ZIP_READER} ` +
      '(in packages/engines/src/formats/epub). See "libraries" in structure.config.json.',
  },
  {
    fixture: "engine-imports-an-original",
    path: "packages/engines/src/pages/example.ts",
    line:
      "FAIL  host folders — packages/engines/src/pages/example.ts:2 imports " +
      '"../vendor/foliate-js/original/paginator.js": only these parts of the library may be imported, each in its own ' +
      `folder: ${COPY}/epub.js (in packages/engines/src/formats/epub); ${COPY}/paginator.js ` +
      '(in packages/engines/src/pages). See "libraries" in structure.config.json.',
  },
];

describe("the fixtures", () => {
  it.each([...ROWS, ...DOORS, ...MODULES, ...COPIED])(
    "$fixture fails with its own line",
    ({ fixture, path, line }) => {
      const text = readFileSync(new URL(`${fixture}.fixture.ts`, FIXTURES), "utf8");

      expect(makeRepository({ [path]: text }).sources[0]?.imports).toHaveLength(1);
      // The list has one line: the fixture breaks one rule and no other.
      expect(findFailuresExceptDeadFiles({ ...SURROUNDINGS, [path]: text })).toEqual([line]);
    },
  );

  it("cover every layer", () => {
    expect(ROWS.map(({ layer }) => layer)).toEqual(LAYER_NAMES);
  });
});
