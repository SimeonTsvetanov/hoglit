import { describe, expect, it } from "vitest";
import { findFailures } from "./test/made-up-repository.ts";

const NOTES = "app/src/features/notes/index.ts";
const REGISTRY = "app/src/shell/registry/index.ts";

/** Returns the names of the rules that a made-up file breaks. */
function failuresOf(path: string, code: string): readonly string[] {
  return findFailures({ [path]: code }).map((line) => line.replace(/^FAIL {2}(.*?) — .*/, "$1"));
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
    expect(failuresOf(REGISTRY, code)).toEqual(["layer boundaries"]);
  });

  it("lets a feature reach the shell by a path: both are in one package", () => {
    expect(failuresOf(NOTES, 'import "../../shell/registry/index.ts";')).toEqual([]);
  });

  it("lets a layer name data outside the layers, such as a sample book", () => {
    const code = 'new URL("../../../samples/a.epub", import.meta.url);';

    expect(failuresOf("packages/engines/src/a.test.ts", code)).toEqual([]);
  });

  it("holds for a test inside a layer too", () => {
    expect(failuresOf("packages/core/src/a.test.ts", 'import "@app/platform";')).toEqual([
      "layer boundaries",
    ]);
  });

  it("passes a package only by its doors for a test inside a layer too", () => {
    const code = 'import "../../core/src/clamp.ts";';

    expect(failuresOf("packages/engines/src/a.test.ts", code)).toEqual(["package doors"]);
  });

  it("is open for the file that puts the app together", () => {
    const code = 'import "@app/engines"; import "./features/notes/index.ts";';

    expect(failuresOf("app/src/main.web.ts", code)).toEqual([]);
  });
});

describe("the doors of a package", () => {
  it("is not needed inside the package itself", () => {
    expect(failuresOf("packages/core/src/a.ts", 'import "./b/c.ts";')).toEqual([]);
  });

  it.each(["app/vite.config.ts", "scripts/a.ts", "app/src/main.web.ts"])(
    "is needed by %s, which is in no layer",
    (path) => {
      expect(failuresOf(path, 'import "@app/core/src/clamp.ts";')).toEqual(["package doors"]);
    },
  );

  it("tells a package without a door how to get one", () => {
    const [line] = findFailures({ "app/src/main.web.ts": 'import "@app/app";' });

    expect(line).toContain("It has no door yet; a new door is a line under");
    expect(line).toContain("app/package.json");
  });

  it("lets a test outside the layers in, for it may import anything", () => {
    expect(failuresOf("tests/e2e/a.spec.ts", 'import "../../packages/core/src/a.ts";')).toEqual([]);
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
    expect(failuresOf(REGISTRY, code)).toEqual(["readable imports"]);
  });

  it.each(["vite/client", "vite", "node:fs", "fs", "cloudflare:workers", "virtual:pwa-register"])(
    "do not include %s",
    (address) => {
      expect(failuresOf("edge/src/a.ts", `import "${address}";`)).toEqual([]);
    },
  );

  it("may name any package in a test outside the layers", () => {
    expect(failuresOf("tests/e2e/a.spec.ts", 'import "left-pad";')).toEqual([]);
  });

  it("may be put together in a test and in a script, which do not ship", () => {
    expect(failuresOf("packages/core/src/a.test.ts", "void import(name);")).toEqual([]);
    expect(failuresOf("scripts/a.ts", "void import(name);")).toEqual([]);
  });
});
