// The settings of this repository say what docs/PLAN.md §2 says, in every direction, not only in the fixtures.
import { posix } from "node:path";
import { describe, expect, it } from "vitest";
import { LAYER_NAMES, type LayerName } from "./config.ts";
import {
  findFailuresExceptDeadFiles,
  makeModule,
  makeRepository,
} from "./test/made-up-repository.ts";

/** The table of PLAN §2, written a second time on purpose: loosening the settings has to break a test. */
const MAY_IMPORT: Readonly<Record<LayerName, readonly LayerName[]>> = {
  core: [],
  platform: ["core"],
  engine: ["core", "platform"],
  shell: ["core", "platform", "engine"],
  feature: ["core", "platform", "engine", "shell"],
  edge: ["core"],
};

/** A made-up file in each layer. */
const FILES: Readonly<Record<LayerName, string>> = {
  core: "packages/core/src/a.ts",
  platform: "packages/platform/src/a.ts",
  engine: "packages/engines/src/a.ts",
  shell: "app/src/shell/registry/index.ts",
  feature: "app/src/features/notes/index.ts",
  edge: "edge/src/a.ts",
};

/** Four layers are a package with a name. Shell and feature share `app/`, so they are reached by a path. */
const PACKAGE_NAMES: Readonly<Partial<Record<LayerName, string>>> = {
  core: "@app/core",
  platform: "@app/platform",
  engine: "@app/engines",
  edge: "@app/edge",
};

/** In app/ every file is in a module. The feature names the module of the shell that it uses. */
const MODULES = {
  ...makeModule("app/src/shell/registry", "shell.registry"),
  ...makeModule("app/src/features/notes", "feature.notes", ["shell.registry"]),
};

const directions = LAYER_NAMES.flatMap((from) =>
  LAYER_NAMES.filter((to) => to !== from).map((to) => ({ from, to })),
);

/** Returns the failures of a file in one layer that imports another layer. */
function importAcross(from: LayerName, to: LayerName): readonly string[] {
  const address = PACKAGE_NAMES[to] ?? posix.relative(posix.dirname(FILES[from]), FILES[to]);
  return findFailuresExceptDeadFiles({ ...MODULES, [FILES[from]]: `import "${address}";` });
}

describe("the layers of this repository", () => {
  it.each(directions.filter(({ from, to }) => MAY_IMPORT[from].includes(to)))(
    "let $from import $to",
    ({ from, to }) => {
      expect(importAcross(from, to)).toEqual([]);
    },
  );

  it.each(directions.filter(({ from, to }) => !MAY_IMPORT[from].includes(to)))(
    "do not let $from import $to",
    ({ from, to }) => {
      expect(importAcross(from, to)).toEqual([
        expect.stringContaining(`: ${from} may not import ${to}; `),
      ]);
    },
  );

  it("lie in the folders the module list names", async () => {
    // Loaded by address, because the module list is plain JavaScript without types.
    const list: unknown = await import(
      new URL("../../docs/architecture/modules.mjs", import.meta.url).href
    );
    const { layers } = makeRepository({ [FILES.core]: "" }).config;

    expect(list).toHaveProperty(
      "LAYERS",
      layers.map(({ name, path }) => expect.objectContaining({ id: name, path }) as unknown),
    );
  });
});
