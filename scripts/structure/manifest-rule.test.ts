import { describe, expect, it } from "vitest";
import { findFailuresExceptDeadFiles, makeModule } from "./test/made-up-repository.ts";

describe("a manifest for every module", () => {
  it.each([
    "app/src/shell/helper.ts",
    "app/src/features/notes/index.ts",
    "packages/core/src/sessions/index.ts",
    "edge/src/profile/index.ts",
  ])("is missed for %s", (path) => {
    expect(findFailuresExceptDeadFiles({ [path]: "" })).toEqual([
      expect.stringContaining(`a manifest for every module — ${path} is in no module`),
    ]);
  });

  it.each(["feature.stats", "shell.notes"])(
    "carries the name of its layer and its folder, not %s",
    (id) => {
      expect(findFailuresExceptDeadFiles(makeModule("app/src/features/notes", id))).toEqual([
        "FAIL  a manifest for every module — app/src/features/notes/module.ts says " +
          `"${id}". Write "feature.notes": the layer and the folder.`,
      ]);
    },
  );

  // One name before "module.ts" in the alphabet and one after it: the order of the files must not matter.
  it.each(["epub", "office"])("does not lie inside another module: %s", (name) => {
    const files = {
      ...makeModule("packages/engines/src/formats", "engine.formats"),
      ...makeModule(`packages/engines/src/formats/${name}`, `engine.${name}`),
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      `FAIL  a manifest for every module — packages/engines/src/formats/${name}/module.ts lies inside another ` +
        "module, packages/engines/src/formats. Move the folder out, or delete one of the two module.ts.",
    ]);
  });

  it("may lie beside a module whose name begins the same way", () => {
    const files = {
      ...makeModule("app/src/shell/look", "shell.look"),
      ...makeModule("app/src/shell/lookup", "shell.lookup"),
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([]);
  });

  it("is the only one with its name", () => {
    const files = {
      ...makeModule("packages/engines/src/formats/epub", "engine.epub"),
      ...makeModule("packages/engines/src/old/epub", "engine.epub"),
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      'FAIL  a manifest for every module — packages/engines/src/old/epub/module.ts says "engine.epub", but ' +
        "packages/engines/src/formats/epub has that name already. Rename one of the two folders.",
    ]);
  });

  it.each(["packages/core/src/test/module.ts", "scripts/shared/module.ts"])(
    "is not looked for in %s",
    (path) => {
      expect(findFailuresExceptDeadFiles({ [path]: "" })).toEqual([]);
    },
  );

  it("is missed behind a door of a package", () => {
    const files = {
      "packages/engines/package.json":
        '{ "name": "@app/engines", "exports": { "./pages": "./src/pages/engine.ts" } }',
      "packages/engines/src/pages/engine.ts": "",
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("packages/engines/src/pages/engine.ts is in no module"),
    ]);
  });

  it("is not asked of a file in no layer, and its door is closed to every layer", () => {
    const files = {
      "app/package.json":
        '{ "name": "@app/app", "exports": { "./headers": "./build/headers.ts" } }',
      "app/build/headers.ts": "",
      "scripts/publish.ts": 'import "@app/app/headers";',
    };
    const look = makeModule("app/src/shell/look", "shell.look");
    const forbidden = { "app/src/shell/look/look.ts": 'import "@app/app/headers";' };

    expect(findFailuresExceptDeadFiles(files)).toEqual([]);
    expect(findFailuresExceptDeadFiles({ ...files, ...look, ...forbidden })).toEqual([
      expect.stringContaining("app/src/shell/look/look.ts:1"),
    ]);
  });

  it.each([
    "packages/core/src/index.ts",
    "edge/src/routes/list.ts",
    "packages/core/src/test/index.ts",
    "packages/engines/src/vendor/a.ts",
  ])("is not asked for %s, which belongs to no single module", (path) => {
    expect(findFailuresExceptDeadFiles({ [path]: "" })).toEqual([]);
  });
});
