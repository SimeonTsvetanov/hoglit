// The promise of the release switch: a module that sleeps costs its readers nothing but its manifest. First on a made-up
// app, then on the real one.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { build, normalizePath, type Plugin, type Rolldown } from "vite";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";
import { findSleepingFiles } from "../build/sleeping-parts.ts";
import { DORMANT } from "../src/dormant.ts";
import { MODULES } from "../src/modules.ts";
import { buildInMemory } from "./build-app.ts";
import { writeMadeUpFiles } from "./made-up-files.ts";

const PAGE = '<!doctype html><script type="module" src="/main.ts"></script>';
/** An app with one module that is awake and one, `quiet`, of which the test says whether it sleeps. */
const MADE_UP_APP = {
  "index.html": PAGE,
  "main.ts": 'import { quiet } from "./quiet/module.ts"; quiet(); void import("./loud/part.ts");',
  "loud/part.ts": 'import { both } from "../both.ts"; both("LOUD");',
  "quiet/module.ts": 'export const quiet = () => { alert("MANIFEST"); void import("./part.ts"); };',
  "quiet/part.ts":
    'import { both } from "../both.ts"; import "./part.css"; import("./deeper.ts"); both("QUIET");',
  "quiet/part.css": "p { color: red }",
  "quiet/deeper.ts": 'import picture from "../only-quiet.svg"; alert(`DEEPER ${picture}`);',
  "only-quiet.svg": "<svg><title>ONLY-QUIET</title></svg>",
  "both.ts": "export const both = (text) => { alert(`BOTH ${text}`); };",
};

/** Builds the made-up app and returns the text of all files that are awake, and of all that sleep with these folders. */
async function sortFiles(...folders: readonly string[]) {
  const root = writeMadeUpFiles(MADE_UP_APP);
  const sorted = { awake: "", asleep: "" };
  const sort: Plugin = {
    name: "sort-files",
    generateBundle: {
      order: "post",
      handler: (_options, bundle) => {
        const names = findSleepingFiles(
          bundle,
          folders.map((folder) => join(root, folder)),
        );
        for (const file of Object.values(bundle)) {
          const text = file.type === "chunk" ? file.code : file.source.toString();
          sorted[names.has(file.fileName) ? "asleep" : "awake"] += text;
        }
      },
    },
  };
  await build({
    root,
    configFile: false,
    logLevel: "silent",
    build: { write: false, assetsInlineLimit: 0 },
    plugins: [sort],
  });
  return sorted;
}

/** Returns the names of the scripts that come with the first screen: the entry, and all that it imports at once. */
function findFirstScripts(bundle: Rolldown.OutputBundle): ReadonlySet<string> {
  const first = new Set(
    Object.values(bundle).flatMap((file) =>
      file.type === "chunk" && file.isEntry ? [file.fileName] : [],
    ),
  );
  // A set goes on to what is added while it is walked.
  for (const name of first) {
    const file = bundle[name];
    if (file?.type === "chunk") for (const imported of file.imports) first.add(imported);
  }
  return first;
}

describe("the parts of a made-up module that sleeps", () => {
  it("are all that it loads later, but not its manifest, nor what somebody awake uses too", async () => {
    const { awake, asleep } = await sortFiles("quiet");
    for (const text of ["MANIFEST", "LOUD", "BOTH"]) {
      expect(awake).toContain(text);
      expect(asleep).not.toContain(text);
    }
    for (const text of ["QUIET", "DEEPER", "color:red", "ONLY-QUIET"]) {
      expect(asleep).toContain(text);
      expect(awake).not.toContain(text);
    }
  });

  it("are none when nobody sleeps, or only a module whose name begins the same", async () => {
    expect((await sortFiles()).asleep).toBe("");
    expect((await sortFiles("qui")).asleep).toBe("");
  });
});

/** What knows the files of a format: a few lines of every engine in one script, which all are asked with (`KNOWS_FILES`). */
const KNOWS_FILE = /\/knows-\w+\.ts$/;

describe("the app as it ships", () => {
  it("keeps of a module that sleeps only its manifest, which comes with the first screen", async () => {
    // A line in DORMANT may outlive its module.
    const sleepers = MODULES.filter(({ id }) => DORMANT.has(id));
    const asleep = sleepers.map(({ id }) => `/${moduleFolder(id)}/`);
    /** The address of every script that is loaded later in which something of a sleeping module stands. */
    const partsOfSleepers: string[] = [];
    const note: Plugin = {
      name: "note-parts",
      generateBundle: (_options, bundle) => {
        const first = findFirstScripts(bundle);
        for (const file of Object.values(bundle)) {
          if (file.type !== "chunk" || first.has(file.fileName)) continue;
          const isPart = file.moduleIds
            .filter((id) => !KNOWS_FILE.test(id))
            .some((id) => asleep.some((folder) => normalizePath(id).includes(folder)));
          if (isPart) partsOfSleepers.push(`/${file.fileName}`);
        }
      },
    };
    const built = await buildInMemory({ root: join(import.meta.dirname, ".."), plugins: [note] });
    const worker = built.get("service-worker.js") ?? "";
    expect(worker).toContain("/assets/index-");
    if (asleep.length > 0) expect(partsOfSleepers).not.toEqual([]);
    expect(partsOfSleepers.filter((address) => worker.includes(address))).toEqual([]);
  });
});
