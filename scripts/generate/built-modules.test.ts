// Loads modules that are written to a temporary folder: the search and the import are what is tested here.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Layer } from "../structure/config.ts";
import { loadBuiltModules, type BuiltModule } from "./built-modules.ts";

const LAYERS: readonly Layer[] = [
  { name: "core", path: "packages/core", mayImport: [] },
  { name: "engine", path: "packages/engines", mayImport: ["core"] },
];
const TEXT = "packages/core/src/text";
const MANIFEST =
  'export const coreText = { id: "core.text", wave: 1, what: "Sentences", needs: [] };';
const DOOR = 'export { coreText } from "./module.ts";';

describe("loadBuiltModules", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "modules-"));
    writeFileSync(join(root, "package.json"), '{"type":"module"}');
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  /** Writes the files and loads the modules among them. */
  function load(files: Readonly<Record<string, string>>): Promise<readonly BuiltModule[]> {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    return loadBuiltModules({ root, paths: Object.keys(files), layers: LAYERS });
  }

  it("finds a module by its module.ts alone, however deep its folder lies", async () => {
    const epub = "packages/engines/src/formats/epub";
    const modules = await load({
      [`${TEXT}/module.ts`]: MANIFEST,
      [`${TEXT}/index.ts`]: DOOR,
      [`${epub}/module.ts`]: MANIFEST.replace("coreText", "engineEpub").replace(
        "core.text",
        "engine.epub",
      ),
      [`${epub}/index.ts`]: DOOR.replace("coreText", "engineEpub"),
    });

    expect(modules.map(({ folder, manifest }) => [folder, manifest.id])).toEqual([
      [TEXT, "core.text"],
      [epub, "engine.epub"],
    ]);
  });

  it("leaves alone what is no module: a test folder, and a folder in no layer", async () => {
    const files = {
      [`${TEXT}/test/module.ts`]: "",
      "scripts/text/module.ts": "",
      "packages/core-extra/text/module.ts": "",
    };

    expect(await load(files)).toEqual([]);
  });

  it("asks for a name that JavaScript allows when the folder has a hyphen", async () => {
    const folder = "packages/engines/src/read-aloud";
    const [module] = await load({
      [`${folder}/module.ts`]: MANIFEST.replace("coreText", "engineReadAloud").replace(
        "core.text",
        "engine.read-aloud",
      ),
      [`${folder}/index.ts`]: DOOR.replace("coreText", "engineReadAloud"),
    });

    expect(module?.manifest.id).toBe("engine.read-aloud");
  });

  it("finds a kind by its `keeps`", async () => {
    const [module] = await load({
      [`${TEXT}/module.ts`]: MANIFEST,
      [`${TEXT}/index.ts`]: `${DOOR}
        export const PLACE = { name: "place", version: 1, fields: {}, keeps: "latest" };
        export const READ = { name: "read", version: 1, fields: {}, keeps: "all" };
        export const LIMITS = { keeps: 3 };
        export const nothing = null;`,
    });

    expect(module?.kinds.map(({ exportName }) => exportName)).toEqual(["PLACE", "READ"]);
  });

  it.each([
    {
      name: "a module without a door",
      files: { "module.ts": MANIFEST },
      message: `${TEXT}/index.ts is missing, although module.ts is there: add the door`,
    },
    {
      name: "a door that keeps the manifest to itself",
      files: { "module.ts": MANIFEST, "index.ts": "export const other = 1;" },
      message: `name it coreText in module.ts and write export { coreText } from "./module.ts"; in the door`,
    },
    {
      name: "a door that cannot be loaded",
      files: { "module.ts": MANIFEST, "index.ts": 'import "./gone.ts";' },
      message: new RegExp(`${TEXT}/index.ts cannot be loaded: .*gone.*Repair it`),
    },
    {
      name: "a manifest that was copied and kept its id",
      files: { "module.ts": MANIFEST.replace("core.text", "core.sync"), "index.ts": DOOR },
      message: "says it is core.sync, but its folder is the place of core.text: correct the id",
    },
  ])("refuses $name and says what to do", async ({ files, message }) => {
    const placed = Object.entries(files).map(([file, text]) => [`${TEXT}/${file}`, text]);

    await expect(load(Object.fromEntries(placed) as Record<string, string>)).rejects.toThrow(
      message,
    );
  });

  // `verify` starts with this command, so the compiler has not looked at the manifest yet.
  it.each([
    "id: 1",
    "what: undefined",
    'wave: "1"',
    'needs: "core.contracts"',
    'emits: "book.added"',
    "emits: undefined",
    "hears: []",
    "slots: null",
    "slots: undefined",
    "switchedOff: null",
    "switchedOff: undefined",
    'switchedOff: { by: ["personal"] }',
  ])("refuses a manifest with a field of the wrong form: %s", async (field) => {
    const files = {
      [`${TEXT}/module.ts`]: MANIFEST.replace("needs: []", `needs: [], ${field}`),
      [`${TEXT}/index.ts`]: DOOR,
    };

    await expect(load(files)).rejects.toThrow(
      `coreText in ${TEXT}/module.ts is not a manifest: write it with defineModule`,
    );
  });

  it.each(['"never"', '{ by: ["personal"], readerNotices: "No text" }'])(
    "accepts a manifest that says it is switched off by %s",
    async (switchedOff) => {
      const manifest = MANIFEST.replace("needs: []", `needs: [], switchedOff: ${switchedOff}`);

      expect(
        await load({ [`${TEXT}/module.ts`]: manifest, [`${TEXT}/index.ts`]: DOOR }),
      ).toHaveLength(1);
    },
  );
});
