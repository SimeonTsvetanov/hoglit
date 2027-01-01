// What makes the app open without a connection: writes service-worker.js, our worker (app/service-worker) with two lists of
// files. What is in the first is kept at the first visit; what is in the second, the later parts, when each is first used. In
// neither are the icons for the phone and what only a sleeping module loads.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { APP_LANGUAGES, INTERNAL_ID } from "@app/core/contracts";
import { type Plugin, type Rolldown, transformWithOxc } from "vite";
import { SHARED_FILES } from "../src/shared-files.ts";
import { VERSION_MESSAGES } from "../src/version-messages.ts";
import {
  addressOf,
  NOT_FOUND_PAGE,
  NOT_KEPT_NOTE,
  SIGNED_IN_PAGE,
  SIGNED_IN_SCRIPT,
} from "./addresses.ts";
import {
  divideFiles,
  type FilledPart,
  findPartProblem,
  type LaterPart,
  listLaterParts,
} from "./later-parts.ts";
import { findSleepingFiles } from "./sleeping-parts.ts";
import { type BuiltFile, findWeightProblem } from "./weigh-files.ts";

const WORKER = join(import.meta.dirname, "../service-worker/service-worker.ts");

/**
 * The most that the files of the first visit may weigh together, in bytes on their way to the reader. Everybody pays it,
 * also for what they never open. When more is needed, a large part is kept when it is first used (`keepLater`), and this
 * number stays. Only one more language may raise it, by the 24 KB of its words: 330 KB are for the first two.
 */
const FIRST_VISIT_LIMIT = 330_000 + 24_000 * (APP_LANGUAGES.length - 2);

/**
 * The same for all later parts together, which only somebody who uses every one of them pays. The four reading fonts, upright
 * and italic, Latin and Cyrillic, have 602 KB of it beside the letters of the app; the player and what reads the tags of a
 * recording have 51 KB; all parts had 801 KB on 2026-12-24 and 956 KB on 2026-12-25. What opens a PDF has 770 KB by itself since
 * 2026-12-26 (docs/DECISIONS.md), and only who adds one gets it. What unpacks a RAR has 113 KB.
 * The screen of a book came here from the first visit, 23 KB, and the licences of Google's libraries in the Android app grew by 60.
 * The ship of the hedgehog came on 2026-12-28 with 170 KB, 100 of them more than the 70 that were free (docs/DECISIONS.md).
 * The converter came on 2026-12-30 with 27 KB, and will read recordings too. The lists of the free books came the same day with 165 KB,
 * for whoever opens them (docs/DECISIONS.md). What makes the sound of our own voices came on 2026-12-31 with 163 KB, 128 of them the
 * six samples, for whoever looks at those voices. The readers of DOC, CHM, DjVu and MHTML came on 2027-01-01; each comes with the first
 * book of its kind.
 */
const LATER_PARTS_LIMIT = 3_000_000;

/**
 * The most that the later parts may weigh together that everybody gets behind the first screen (`isForEverybody`). 170 KB until
 * the part of the profile came (7.6 KB), 180 until the links and notes of a book did,
 * 185 until the answers of Help moved here from the first visit, 6 KB, and 192 until
 * the glass on the pictures came and more of the first visit moved here (docs/DECISIONS.md, 2026-12-27, 28 and 30), and 202 until
 * Settings got the choice of the full screen, and 204 until the shelves of a reader came: what needs a book moved here from the first
 * visit with them, 24 KB together, and 228 until what records an open book moved here too, and 232 until
 * a reader could make shelves, 4 KB, and 238 until our own voices stood beside those of the device, 3 KB, without which the voice of the
 * device could not begin either (docs/DECISIONS.md, 2026-12-30 and 31), and 242 until what tells the kind of a file moved here from the
 * first visit, and 246 until the section of the reminder came, 1 KB. One more language may raise it, by the 12 KB of its words here.
 */
const FOR_EVERYBODY_LIMIT = 248_000 + 12_000 * (APP_LANGUAGES.length - 2);

/**
 * What no worker keeps. The pictures in the first folder only the phone asks for, when it installs the app, and then it has a
 * connection. A dictionary is asked for by the reader, once, and the app then has it among the files of the reader. The files of
 * our voices are asked for in the same way, and lie in a store of their own (`platform.voice`). What they say as a sample is kept.
 */
const NEVER_KEPT = /^\/(icons|dictionaries|voices(?!\/hello-))\//;

/**
 * Adds the service worker to the build. Fails the build when the files it would keep are too heavy, or a later part of
 * another plugin (`keepLater`) cannot be kept apart from the rest.
 *
 * @param sleepingFolders - The folders of the modules that sleep, as full paths. What only they load is not kept.
 */
export function addServiceWorker(sleepingFolders: readonly string[] = []): Plugin {
  let publicFolder = "";
  /** The Android app has all files with it: nobody waits for one, and none is fetched. What it shares with the web is weighed there. */
  let isFetched = true;
  let parts: readonly LaterPart[] = [];
  return {
    name: "service-worker",
    apply: "build",
    configResolved: (config) => {
      publicFolder = config.publicDir;
      isFetched = config.mode !== "android";
      parts = listLaterParts(config.plugins);
    },
    generateBundle: {
      // After all others: the hashes have to be of the files as they ship. The page has its security policy by then, and
      // the scripts have the addresses of the styles that Vite writes into them last.
      order: "post",
      async handler(_options, bundle) {
        const files = [...listBuiltFiles(bundle), ...readPublicFiles(publicFolder)];
        const asleep = new Set([...findSleepingFiles(bundle, sleepingFolders)].map(addressOf));
        // Only the server sends its page for an address that it does not have.
        asleep.add(NOT_FOUND_PAGE);
        // Whoever comes to this page comes from Google, so with a connection.
        asleep.add(SIGNED_IN_PAGE).add(SIGNED_IN_SCRIPT);
        const awake = files.filter(({ address }) => !asleep.has(address));
        const { first, later } = divideFiles(awake, parts);
        const problem =
          findPartProblem(bundle, files, parts) ??
          (isFetched ? findHeavyGroup(first, later) : undefined);
        if (problem !== undefined) this.error(problem);
        const source = await writeWorker(first, later);
        this.emitFile({ type: "asset", fileName: "service-worker.js", source });
      },
    },
  };
}

function listBuiltFiles(bundle: Rolldown.OutputBundle): readonly BuiltFile[] {
  return Object.values(bundle).map((file) => ({
    address: addressOf(file.fileName),
    content: file.type === "chunk" ? file.code : file.source,
  }));
}

/** Reads the files that Vite will copy as they are, after this plugin has run. */
function readPublicFiles(folder: string): readonly BuiltFile[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => ({ path, address: addressOf(relative(folder, path)) }))
    .filter(({ address }) => !NEVER_KEPT.test(address))
    .map(({ path, address }) => ({ address, content: readFileSync(path) }));
}

/** Says what to do when the files of the first visit or the later parts are too heavy. */
function findHeavyGroup(
  first: readonly BuiltFile[],
  later: readonly FilledPart[],
): string | undefined {
  return (
    findWeightProblem({
      files: first,
      limit: FIRST_VISIT_LIMIT,
      what: "The files that everybody keeps at the first visit",
      nextStep:
        "Make them smaller, or keep a large part only when it is first used: `keepLater` in app/build/later-parts.ts.",
    }) ??
    findWeightProblem({
      files: later.filter((part) => part.isForEverybody).flatMap(({ files }) => files),
      limit: FOR_EVERYBODY_LIMIT,
      what: "The parts that everybody gets behind the first screen",
      nextStep: "Make them smaller, or take `isForEverybody` from a part that few readers need.",
    }) ??
    findWeightProblem({
      files: later.flatMap(({ files }) => files),
      limit: LATER_PARTS_LIMIT,
      what: "The parts that are kept when they are first used",
      nextStep:
        "Make them smaller, or leave one out. Raising LATER_PARTS_LIMIT in app/build/offline.ts is a decision for " +
        "docs/DECISIONS.md.",
    })
  );
}

/** Translates the worker to JavaScript and fills in its constants. */
async function writeWorker(
  first: readonly BuiltFile[],
  later: readonly FilledPart[],
): Promise<string> {
  const keptFiles = first.map(describeFile);
  const laterParts = later.map(({ name, isForEverybody, files }) => {
    const described = files.map(describeFile);
    return { name, id: fingerprint(described), isForEverybody, files: described };
  });
  const { code } = await transformWithOxc(readFileSync(WORKER, "utf8"), WORKER, {
    // Not a module: a browser of today would accept one, but only when `register` says so too, and it imports nothing.
    sourceType: "script",
    define: {
      KEPT_FILES: JSON.stringify(keptFiles),
      BUILT_PARTS: JSON.stringify(laterParts),
      NOT_KEPT_NOTE: JSON.stringify(NOT_KEPT_NOTE),
      STORE_PREFIX: JSON.stringify(`${INTERNAL_ID}:`),
      BUILD_ID: JSON.stringify(fingerprint([keptFiles, laterParts])),
      VERSION_MESSAGES: JSON.stringify(VERSION_MESSAGES),
      SHARED_FILES: JSON.stringify(SHARED_FILES),
    },
  });
  return code;
}

/** Returns what the worker has to know of a file: its address, and the hash that the browser compares the content with. */
function describeFile({ address, content }: BuiltFile) {
  const hash = createHash("sha256").update(content).digest("base64");
  return { address, integrity: `sha256-${hash}` };
}

/** Returns a short name for a list of files: another one as soon as a single byte differs. */
function fingerprint(list: unknown): string {
  return createHash("sha256").update(JSON.stringify(list)).digest("hex").slice(0, 12);
}
