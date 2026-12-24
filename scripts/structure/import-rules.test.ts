import { describe, expect, it } from "vitest";
import {
  changeSettings,
  findBrokenRules,
  findFailuresExceptDeadFiles,
  makeModule,
} from "./test/made-up-repository.ts";

const NOTES = "app/src/features/notes/index.ts";
const REGISTRY = "app/src/shell/registry/index.ts";
/** Both files stand in a module, and notes may use the registry: only the import itself is wrong or right. */
const MODULES = {
  ...makeModule("app/src/features/notes", "feature.notes", ["shell.registry"]),
  ...makeModule("app/src/shell/registry", "shell.registry"),
};

/** Returns the names of the rules that one more file breaks. */
function rulesBrokenBy(path: string, code: string): readonly string[] {
  return findBrokenRules({ ...MODULES, [path]: code });
}

describe("the way out of a layer", () => {
  it.each([
    { name: "a type", code: 'import type { A } from "../../features/notes/index.ts";' },
    { name: "a re-export", code: 'export { a } from "../../features/notes/index.ts";' },
    { name: "a later load", code: 'void import("../../features/notes/index.ts");' },
    { name: "a list of files", code: 'import.meta.glob("../../features/*/index.ts");' },
    { name: "a list over all folders", code: 'import.meta.glob("../../*/notes/index.ts");' },
    { name: "a worker", code: 'new URL("../../features/notes/worker.ts", import.meta.url);' },
    { name: "a file with a wish", code: 'import "../../features/notes/a.ts?worker";' },
    {
      name: "the address of a script",
      code: 'new URL("../../../../scripts/a.ts", import.meta.url);',
    },
    { name: "a style file", code: 'import "../../features/notes/a.css";' },
    { name: "a detour", code: 'import "../../shell/../features/notes/index.ts";' },
    { name: "the start of the app", code: 'import "../../main.web.ts";' },
    { name: "a file between the layers", code: 'import "../../helper.ts";' },
    { name: "a style file between the layers", code: 'import "../../helper.css";' },
    { name: "a script", code: 'import "../../../../scripts/structure/paths.ts";' },
    { name: "a place outside the repository", code: 'import "../../../../../elsewhere/a.ts";' },
    { name: "the package's own name", code: 'import "@app/app/src/features/notes/index.ts";' },
  ])("is closed for $name", ({ code }) => {
    expect(rulesBrokenBy(REGISTRY, code)).toEqual(["layer boundaries"]);
  });

  it("lets a feature reach the shell by a path: both are in one package", () => {
    expect(rulesBrokenBy(NOTES, 'import "../../shell/registry/index.ts";')).toEqual([]);
  });

  it("lets a layer name data outside the layers, such as a picture of the website", () => {
    const code = 'new URL("../../../site/a.svg", import.meta.url);';

    expect(rulesBrokenBy("packages/engines/src/a.test.ts", code)).toEqual([]);
  });

  it.each(["packages/core/src/a.test.ts", "packages/engines/src/test/kit.ts"])(
    "lets a test ask for a sample at the door of the shelf: %s",
    (path) => {
      expect(rulesBrokenBy(path, 'import { readBook } from "@app/samples";')).toEqual([]);
    },
  );

  it("lets no test import the test code of the repository around the layers", () => {
    const code = 'import "../../../scripts/structure/test/made-up-repository.ts";';

    expect(rulesBrokenBy("packages/core/src/a.test.ts", code)).toEqual(["layer boundaries"]);
  });

  it("lets no test reach behind the door of the shelf", () => {
    const code = 'new URL("../../../samples/shelf/alice/book.epub", import.meta.url);';

    expect(rulesBrokenBy("packages/engines/src/a.test.ts", code)).toEqual(["package doors"]);
  });

  it("holds for a test inside a layer too", () => {
    const code = 'import "@app/platform/storage";';

    expect(rulesBrokenBy("packages/core/src/a.test.ts", code)).toEqual(["layer boundaries"]);
  });

  it("passes a package only by its doors for a test inside a layer too", () => {
    const code = 'import "../../core/src/contracts/internal-id.ts";';

    expect(rulesBrokenBy("packages/engines/src/a.test.ts", code)).toEqual(["package doors"]);
  });

  it("is open for the file that puts the app together", () => {
    const code = 'import "@app/platform/storage"; import "./features/notes/index.ts";';

    expect(rulesBrokenBy("app/src/main.web.ts", code)).toEqual([]);
  });
});

describe("the doors of a package", () => {
  it("is not needed inside the package itself", () => {
    expect(rulesBrokenBy("packages/core/src/a.ts", 'import "./b/c.ts";')).toEqual([]);
  });

  it.each(["app/vite.config.ts", "scripts/a.ts", "app/src/main.web.ts"])(
    "is needed by %s, which is in no layer",
    (path) => {
      expect(rulesBrokenBy(path, 'import "@app/core/src/contracts/internal-id.ts";')).toEqual([
        "package doors",
      ]);
    },
  );

  it("tells a package without a door how to get one", () => {
    const [line] = findFailuresExceptDeadFiles({
      "app/package.json": '{ "name": "@app/app" }',
      "app/src/main.web.ts": 'import "@app/app";',
    });

    expect(line).toContain("It has no door yet; a new door is a line under");
    expect(line).toContain("app/package.json");
  });

  it("lets a test outside the layers in, for it may import anything", () => {
    expect(rulesBrokenBy("tests/e2e/a.spec.ts", 'import "../../packages/core/src/a.ts";')).toEqual(
      [],
    );
  });
});

describe("imports nobody can follow", () => {
  it.each([
    { name: "a short name for a folder", code: 'import "@/features/notes/index.ts";' },
    { name: "a private name", code: 'import "#features/notes";' },
    { name: "a path from the web root", code: 'import "/src/features/notes/index.ts";' },
    { name: "a package nobody declared", code: 'import "left-pad";' },
    { name: "a name of ours that does not exist", code: 'import "@app/plattform";' },
    { name: "a longer name than ours", code: 'import "@app/core-extra";' },
    { name: "a web address", code: 'import "https://example.org/a.js";' },
    { name: "a file address", code: 'import "file:///packages/platform/src/index.ts";' },
    { name: "a short name like a scheme", code: 'import "app:features/notes";' },
    {
      name: "a path through the links",
      code: 'import "../../../node_modules/@app/core/src/a.ts";',
    },
    {
      name: "a list that starts in another folder",
      code: 'import.meta.glob("./*/index.ts", { base: "../../features" });',
    },
    { name: "a path put together", code: "void import(`../../features/${name}/index.ts`);" },
  ])("are refused: $name", ({ code }) => {
    expect(rulesBrokenBy(REGISTRY, code)).toEqual(["readable imports"]);
  });

  it.each(["vite/client", "vite", "node:fs", "fs", "cloudflare:workers", "virtual:pwa-register"])(
    "do not include %s",
    (address) => {
      expect(rulesBrokenBy("scripts/a.ts", `import "${address}";`)).toEqual([]);
    },
  );

  it("may name any package in a test outside the layers", () => {
    expect(rulesBrokenBy("tests/e2e/a.spec.ts", 'import "left-pad";')).toEqual([]);
  });

  it("may be put together in a test and in a script, which do not ship", () => {
    expect(rulesBrokenBy("packages/core/src/a.test.ts", "void import(name);")).toEqual([]);
    expect(rulesBrokenBy("scripts/a.ts", "void import(name);")).toEqual([]);
  });
});

describe("the host folder of a library", () => {
  const settings = {
    "structure.config.json": changeSettings({
      libraries: {
        dexie: ["packages/platform/src/storage", "packages/platform/src/files"],
        "@capacitor/app": ["packages/platform/src/window"],
      },
    }),
    "packages/platform/package.json":
      '{ "name": "@app/platform", "dependencies": { "dexie": "4.4.7", "ky": "2.0.0", "@capacitor/app": "8.0.0" } }',
  };

  it.each([
    { path: "packages/platform/src/storage/a.ts", address: "dexie" },
    { path: "packages/platform/src/files/a.ts", address: "dexie" },
    { path: "packages/platform/src/window/a.ts", address: "@capacitor/app/web" },
  ])("may import it: $address in $path", ({ path, address }) => {
    expect(findBrokenRules({ ...settings, [path]: `import "${address}";` })).toEqual([]);
  });

  it.each([
    { path: "packages/platform/src/net/a.ts", address: "dexie" },
    { path: "packages/platform/src/net/a.ts", address: "dexie/import-wrapper.mjs" },
    { path: "packages/platform/src/storage-extra/a.ts", address: "dexie" },
  ])("alone may import it, not $address in $path", ({ path, address }) => {
    const files = { ...settings, [path]: `import type {} from "${address}";` };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining(
        "only packages/platform/src/storage, packages/platform/src/files may import dexie. Use what is offered there",
      ),
    ]);
  });

  it.each(["ky", "node:fs", "fs/promises", "cloudflare:workers"])(
    "has to be chosen before %s ships",
    (address) => {
      const files = { ...settings, "packages/platform/src/net/a.ts": `import "${address}";` };

      expect(findFailuresExceptDeadFiles(files)).toEqual([
        expect.stringMatching(
          /host folders — .* nobody has decided .* under "libraries" in structure\.config\.json/,
        ),
      ]);
    },
  );

  it.each(["app/src/start-app.ts", "packages/platform/src/net/a.config.ts"])(
    "has to be chosen for %s too, which ships",
    (path) => {
      expect(findBrokenRules({ ...settings, [path]: 'import "ky";' })).toEqual(["host folders"]);
    },
  );

  it.each([
    "packages/platform/src/net/a.test.ts",
    "packages/platform/vite.config.ts",
    "scripts/a.ts",
  ])("does not matter for %s, which never ships", (path) => {
    expect(findFailuresExceptDeadFiles({ ...settings, [path]: 'import "ky";' })).toEqual([]);
  });
});
