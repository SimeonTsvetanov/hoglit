// Every kind of record that a module offers fits the storage steps, what an older app has stored still opens with it, and
// the privacy page tells the reader of it.
// The storage cannot test this itself: platform may not import the modules above it.
import { readFileSync, globSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_LANGUAGES, INTERNAL_ID } from "@app/core/contracts";
import { FACT } from "@app/core/sessions";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { loadBuiltModules } from "../../scripts/generate/built-modules.ts";
import { PRIVACY_TEXTS } from "../../scripts/public/privacy-page.ts";
import { readReleaseRecord } from "../../scripts/released-steps/step-files.ts";
import { isObject } from "../../scripts/shared/json.ts";
import { CONFIG_FILE, parseConfig } from "../../scripts/structure/config.ts";
import { MODULES } from "../src/modules.ts";
import { hasSwitch, PERSONAL_SWITCH } from "../src/shell/registry/index.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const COPIES = "packages/platform/src/storage/steps/*.json";

const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

const paths = globSync("{app,edge,packages/*}/src/**/*.ts", { cwd: ROOT });
const { layers } = parseConfig(read(CONFIG_FILE));
const modules = await loadBuiltModules({ root: ROOT, paths, layers });
const kinds = modules.flatMap((module) => module.kinds.map(({ kind }) => kind));

/** The beginning of the key of every record of a kind, as `keyPrefixOf` of the storage writes it. */
const prefixOf = (kindName: string): string => `${INTERNAL_ID}:${kindName}:`;

/** Returns the cells of a device that holds a saved copy: `<INTERNAL_ID>:<kind>:<id>` → JSON text. */
function cellsOf(copy: unknown): Map<string, string> {
  const lists = Object.entries(isObject(copy) ? copy : {});
  return new Map(
    lists.flatMap(([kindName, records]) =>
      (Array.isArray(records) ? records : [])
        .filter(isObject)
        .map(
          (record) => [prefixOf(kindName) + String(record["id"]), JSON.stringify(record)] as const,
        ),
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
      const ids = [...cells.keys()]
        .filter((key) => key.startsWith(prefixOf(kind.name)))
        .map((key) => ({ id: key.slice(prefixOf(kind.name).length) }));
      // The ids too: with keys that the storage does not know it would find nothing, and nothing would be unread.
      expect(await createMemoryStorage({ cells }).list(kind)).toMatchObject({
        ok: true,
        value: { records: ids, unread: [] },
      });
    });
  });
});

describe("the privacy page", () => {
  // The kind is there, but the registry refuses to write it for a module without a personal switch, and today none has
  // one. With the first such module the page has to name it.
  const canSwitch = MODULES.some((module) => hasSwitch(module, "personal"));
  // Facts have their storage step before anybody writes one. The page says only what is true today, so it names them with
  // the module that writes them.
  const canRecordFacts = modules.some(({ manifest }) => manifest.id === "shell.recorder");
  // Nobody writes a kind whose step waits for the first book. In the release that opens books its step is recorded, and
  // from then on the page has to name it.
  const waitingSteps = readReleaseRecord(ROOT).waitForFirstBook.map((step) =>
    Number.parseInt(step, 10),
  );
  const written = kinds
    .filter(({ version }) => !waitingSteps.includes(version))
    .map(({ name }) => name)
    .filter((name) => canSwitch || name !== PERSONAL_SWITCH.name)
    .filter((name) => canRecordFacts || name !== FACT.name);

  it.each(APP_LANGUAGES)("tells in %s of every kind that the app can write", (language) => {
    const { keptRecords } = PRIVACY_TEXTS[language];
    expect(
      written.filter((name) => !Object.hasOwn(keptRecords, name)),
      `Name each kind under keptRecords in site/pages/privacy/${language}.ts, in words that a reader understands. ` +
        "Then run pnpm public:write.",
    ).toEqual([]);
  });

  // Not "of no kind that nobody writes": without a module that can be removed, its line would fail here.
  it.each(APP_LANGUAGES)("tells in %s of no kind that the storage never had", (language) => {
    const keys = copies.flatMap(({ cells }) => [...cells.keys()]);
    expect(
      Object.keys(PRIVACY_TEXTS[language].keptRecords).filter(
        (name) => !keys.some((key) => key.startsWith(prefixOf(name))),
      ),
      `The page may not promise a kind before the app has it. Take each of these out of keptRecords in ` +
        `site/pages/privacy/${language}.ts, or correct its name. Then run pnpm public:write.`,
    ).toEqual([]);
  });
});
