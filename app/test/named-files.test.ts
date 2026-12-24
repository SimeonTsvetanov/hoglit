// No file is taken for lost space that a record names. The clearing up after an import knows by hand which kinds name
// files, and the module that adds another one, such as the reader's own fonts, does not think of an import.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { INTERNAL_ID } from "@app/core/contracts";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryDisk, createMemoryFiles } from "@app/platform/storage/memory-files";
import { expect, it } from "vitest";
import { isObject } from "../../scripts/shared/json.ts";
import { finishLeftImports } from "../src/shell/import/index.ts";
import { startApp } from "../src/start-app.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** Every record of the saved copies of all storage steps, a few of each kind: `<kind>:<id>` → JSON text. */
const records = new Map(
  globSync("packages/platform/src/storage/steps/*.json", { cwd: ROOT })
    .sort()
    .flatMap((path) => {
      const copy: unknown = JSON.parse(readFileSync(join(ROOT, path), "utf8"));
      return Object.entries(isObject(copy) ? copy : {}).flatMap(([kind, list]) =>
        (Array.isArray(list) ? list : [])
          .filter(isObject)
          .map((record) => [`${kind}:${String(record["id"])}`, JSON.stringify(record)] as const),
      );
    }),
);

/**
 * Everything in them that can be the fingerprint of a file, each with the records that hold it. The id of an edition without
 * a `file` is left out: that book was taken off the shelf, and its bytes went with it.
 */
const holders = new Map<string, string[]>();
for (const [key, text] of records) {
  for (const [fingerprint] of text.matchAll(/\b[0-9a-f]{64}\b/g)) {
    if (records.has(`edition:${fingerprint}`) && !records.has(`file:${fingerprint}`)) continue;
    holders.set(fingerprint, [...(holders.get(fingerprint) ?? []), key]);
  }
}

it("the start after a cut-off import removes no file whose fingerprint stands in a record", async () => {
  const disk = createMemoryDisk();
  const pathOf = (name: string): string => `${INTERNAL_ID}/files/${name}`;
  for (const fingerprint of holders.keys()) disk.files.set(pathOf(fingerprint), new Blob(["a"]));
  const nobodys = "0".repeat(64);
  disk.files.set(pathOf(nobodys), new Blob(["a"]));

  // The saved copies hold files on their way too, so there is something to clear up.
  const { registry } = await startApp({
    storage: createMemoryStorage({
      cells: new Map([...records].map(([key, text]) => [`${INTERNAL_ID}:${key}`, text])),
    }),
    storedFiles: createMemoryFiles({ disk }),
    files: { pick: () => Promise.resolve([]), receiveWith: () => () => undefined },
    window: {
      current: () => ({ width: 390, height: 844, hinge: undefined, posture: "flat" }),
      subscribe: () => () => undefined,
    },
  });
  await finishLeftImports(registry.contextOf("shell.import"), () => undefined);

  expect(disk.files.has(pathOf(nobodys)), "It has cleared up.").toBe(false);
  expect(
    [...holders].filter(([fingerprint]) => !disk.files.has(pathOf(fingerprint))),
    "These records name a file that was deleted. Add their kind to findNamed in app/src/shell/import/unnamed-files.ts.",
  ).toEqual([]);
});
