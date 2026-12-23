// Every kind of record that a module offers fits the storage steps, and what an older app has stored still opens with it.
// The storage cannot test this itself: platform may not import the modules above it.
import { readFileSync, globSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { loadBuiltModules } from "../../scripts/generate/built-modules.ts";
import { isObject } from "../../scripts/shared/json.ts";
import { CONFIG_FILE, parseConfig } from "../../scripts/structure/config.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const COPIES = "packages/platform/src/storage/steps/*.json";

const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

const paths = globSync("{app,edge,packages/*}/src/**/*.ts", { cwd: ROOT });
const { layers } = parseConfig(read(CONFIG_FILE));
const modules = await loadBuiltModules({ root: ROOT, paths, layers });
const kinds = modules.flatMap((module) => module.kinds.map(({ kind }) => kind));

/** Returns the cells of a device that holds a saved copy: `<kind>:<id>` → JSON text. */
function cellsOf(copy: unknown): Map<string, string> {
  const lists = Object.entries(isObject(copy) ? copy : {});
  return new Map(
    lists.flatMap(([kindName, records]) =>
      (Array.isArray(records) ? records : [])
        .filter(isObject)
        .map((record) => [`${kindName}:${String(record["id"])}`, JSON.stringify(record)] as const),
    ),
  );
}

const copies = globSync(COPIES, { cwd: ROOT })
  .sort()
  .map((path) => ({ path, cells: cellsOf(JSON.parse(read(path))) }));

describe("the kinds of records of all modules", () => {
  it("are found, so that the tests below look at something", () => {
    expect(kinds.map(({ name }) => name)).toContain("personalSwitch");
  });

  // The storage rejects a kind whose version is not the number of its last step.
  it.each(kinds)("$name fits the storage steps", async (kind) => {
    expect(await createMemoryStorage().list(kind)).toMatchObject({ ok: true });
  });

  // That each copy has a record of every kind its step touches is held by list.test.ts beside the steps.
  it("are looked for in saved copies that hold records", () => {
    expect(copies.some(({ cells }) => cells.size > 0)).toBe(true);
  });

  describe.each(copies)("$path", ({ cells }) => {
    it.each(kinds)("still opens every $name", async (kind) => {
      expect(await createMemoryStorage({ cells }).list(kind)).toMatchObject({
        ok: true,
        value: { unread: [] },
      });
    });
  });
});
