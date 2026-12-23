import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MODULE_PLAN, type PlannedModule, readModuleId, readModulePlan } from "./module-plan.ts";
import { openRepository } from "./repository.ts";

describe("readModuleId", () => {
  it("reads one id", () => {
    expect(readModuleId(["feature.notes"])).toBe("feature.notes");
  });

  it.each([
    ["nothing", []],
    ["two words", ["feature", "notes"]],
    ["two ids", ["feature.notes", "feature.stats"]],
    ["a flag", ["feature.notes", "--wave", "2"]],
  ])("refuses %s, shows how one is named and lists the layers", (_what, words) => {
    expect(() => readModuleId(words)).toThrow(
      "Name one module, like `pnpm new:module feature.notes`. There are no flags: the rest is read from " +
        `${MODULE_PLAN}. The layers are core, platform, engine, shell, feature, edge.`,
    );
  });

  it.each(["features.notes", "feature", ""])('refuses "%s", which begins with no layer', (id) => {
    expect(() => readModuleId([id])).toThrow(
      `"${id}" does not begin with a layer: write the layer, a dot and the name, like \`pnpm new:module ` +
        "feature.notes`. The layers are core, platform, engine, shell, feature, edge.",
    );
  });

  // Before the module plan is asked: it would send the author away to add a line that no command can use.
  it.each(["My Notes", "it's", "", "a.b"])('refuses "%s" as the name of a feature', (name) => {
    expect(() => readModuleId([`feature.${name}`])).toThrow(
      `"${name}" cannot be the name of a file here`,
    );
  });
});

describe("readModulePlan", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "module-plan-"));
    mkdirSync(join(root, "docs/architecture"), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  function readFrom(text: string): Promise<readonly PlannedModule[]> {
    writeFileSync(join(root, MODULE_PLAN), text);
    return readModulePlan(root, openRepository(root));
  }

  it("reads the approved list of this repository", async () => {
    const own = fileURLToPath(new URL("../../", import.meta.url));
    const plan = await readModulePlan(own, openRepository(own));
    expect(plan).toContainEqual(expect.objectContaining({ id: "core.contracts", off: undefined }));
  });

  it("takes every field of a line from the field of the same name", async () => {
    const line = {
      id: "feature.notes",
      what: "Notes",
      wave: 3,
      needs: ["core.text"],
      emits: ["note.changed"],
      hears: ["book.removed"],
      tier: "mixed",
      off: "No notes",
      slot: "reader",
    };
    const never = { ...line, off: "—" };
    const text = `export const MODULES = ${JSON.stringify([line, never])};`;
    expect(await readFrom(text)).toEqual([line, { ...line, off: undefined }]);
  });

  it("refuses a folder that is not the repository", async () => {
    await expect(readModulePlan(root, openRepository(root))).rejects.toThrow(
      `there is no ${MODULE_PLAN} here: run the command at the root of the repository`,
    );
  });

  it.each([
    ["a file without the list", "export const A = 1;", "exports no list called MODULES"],
    [
      "a slip in the code",
      "export const MODULES = [m('it's')];",
      `${MODULE_PLAN} cannot be read (`,
    ],
    ["a line that is no object", "export const MODULES = [1];", "a line is not an object"],
    [
      "a line without an id",
      "export const MODULES = [{ wave: 1 }];",
      "a line without an id has no text",
    ],
    [
      "a line without its wave",
      'export const MODULES = [{ id: "core.text" }];',
      "core.text has no wave from 1 to 7. Write it with m(…), like the lines around it.",
    ],
    [
      "a line with a wave that does not exist",
      'export const MODULES = [{ id: "core.text", wave: 8 }];',
      "core.text has no wave from 1 to 7",
    ],
    [
      "a line of a layer that does not exist",
      'export const MODULES = [{ id: "cores.text" }];',
      `${MODULE_PLAN}: cores.text does not begin with a layer and a dot`,
    ],
    [
      "needs that are no list",
      'export const MODULES = [{ id: "core.text", wave: 1, what: "", off: "—", needs: "core.contracts" }];',
      'core.text has no list of texts for "needs"',
    ],
  ])("refuses %s", async (_what, text, message) => {
    await expect(readFrom(text)).rejects.toThrow(message);
  });
});
