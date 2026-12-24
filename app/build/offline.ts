// What makes the app open without a connection: writes service-worker.js, our worker (app/service-worker) with the list of
// the files it keeps: every file of the build but the icons for the phone and the parts of modules that sleep.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { INTERNAL_ID } from "@app/core/contracts";
import { type Plugin, type Rolldown, transformWithOxc } from "vite";
import { VERSION_MESSAGES } from "../src/version-messages.ts";
import { findSleepingFiles } from "./sleeping-parts.ts";

const WORKER = join(import.meta.dirname, "../service-worker/service-worker.ts");

/**
 * The most that all kept files may weigh together, in bytes on their way to the reader. Everybody pays it at the first
 * visit, also for parts they never open. When the first engine needs more, it is kept when it is first used (docs/PLAN.md
 * §9.4) and does not raise this number.
 */
const KEPT_BYTES_LIMIT = 300_000;

/** Only the phone asks for the pictures in this folder, when it installs the app, and then it has a connection. */
const FOR_THE_PHONE = "/icons/";

/** A file of the build: where the browser asks for it, and what is in it. */
interface BuiltFile {
  readonly address: string;
  readonly content: string | Uint8Array;
}

/**
 * Adds the service worker to the build. Fails the build when the files it would keep are too heavy.
 *
 * @param sleepingFolders - The folders of the modules that sleep, as full paths. What only they load is not kept.
 */
export function addServiceWorker(sleepingFolders: readonly string[] = []): Plugin {
  let publicFolder = "";
  return {
    name: "service-worker",
    apply: "build",
    configResolved: (config) => {
      publicFolder = config.publicDir;
    },
    generateBundle: {
      // After all others: the hashes have to be of the files as they ship. The page has its security policy by then, and
      // the scripts have the addresses of the styles that Vite writes into them last.
      order: "post",
      async handler(_options, bundle) {
        const asleep = findSleepingFiles(bundle, sleepingFolders);
        const files = [...listBuiltFiles(bundle, asleep), ...readPublicFiles(publicFolder)];
        const problem = findWeightProblem(files);
        if (problem !== undefined) this.error(problem);
        const source = await writeWorker(files);
        this.emitFile({ type: "asset", fileName: "service-worker.js", source });
      },
    },
  };
}

/** Lists what Vite has built, but not the files whose names are left out. */
function listBuiltFiles(
  bundle: Rolldown.OutputBundle,
  leftOut: ReadonlySet<string>,
): readonly BuiltFile[] {
  return Object.values(bundle)
    .filter(({ fileName }) => !leftOut.has(fileName))
    .map((file) => ({
      address: addressOf(`/${file.fileName}`),
      content: file.type === "chunk" ? file.code : file.source,
    }));
}

/** Reads the files that Vite will copy as they are, after this plugin has run. */
function readPublicFiles(folder: string): readonly BuiltFile[] {
  // As a browser writes an address: a `#` or `?` in a name would cut it off there, and the worker would ask in vain.
  const asInAddress = (path: string): string => pathToFileURL(path).pathname;
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => ({
      path,
      address: addressOf(asInAddress(path).slice(asInAddress(folder).length)),
    }))
    .filter(({ address }) => !address.startsWith(FOR_THE_PHONE))
    .map(({ path, address }) => ({ address, content: readFileSync(path) }));
}

/** Returns where a browser asks for a file: for a page at the address of its folder, not at its file name. */
function addressOf(path: string): string {
  return path.replace(/\/index\.html$/, "/");
}

/** Says what to do when the files are too heavy, and which ones to look at first. */
function findWeightProblem(files: readonly BuiltFile[]): string | undefined {
  const weights = files
    .map(({ address, content }) => ({ address, bytes: weigh(content) }))
    .toSorted((a, b) => b.bytes - a.bytes);
  const total = weights.reduce((sum, { bytes }) => sum + bytes, 0);
  if (total <= KEPT_BYTES_LIMIT) return undefined;
  const heaviest = weights.slice(0, 5).map(({ address, bytes }) => `${address} ${inKb(bytes)}`);
  return (
    `The files kept for use without a connection weigh ${inKb(total)}, more than ${inKb(KEPT_BYTES_LIMIT)}. ` +
    `The heaviest: ${heaviest.join(", ")}. Make them smaller, or keep a large part only when it is first used ` +
    "(docs/PLAN.md §9.4)."
  );
}

/** Weighs a file as it travels: a server compresses text; a font or a picture is compressed already. */
function weigh(content: string | Uint8Array): number {
  return Math.min(Buffer.byteLength(content), gzipSync(content).length);
}

const inKb = (bytes: number): string => `${(bytes / 1000).toFixed(1)} KB`;

/** Translates the worker to JavaScript and fills in its constants. */
async function writeWorker(files: readonly BuiltFile[]): Promise<string> {
  const keptFiles = JSON.stringify(
    files.map(({ address, content }) => ({
      address,
      integrity: `sha256-${createHash("sha256").update(content).digest("base64")}`,
    })),
  );
  const { code } = await transformWithOxc(readFileSync(WORKER, "utf8"), WORKER, {
    // Not a module: a browser of today would accept one, but only when `register` says so too, and it imports nothing.
    sourceType: "script",
    define: {
      KEPT_FILES: keptFiles,
      STORE_PREFIX: JSON.stringify(`${INTERNAL_ID}:`),
      BUILD_ID: JSON.stringify(createHash("sha256").update(keptFiles).digest("hex").slice(0, 12)),
      VERSION_MESSAGES: JSON.stringify(VERSION_MESSAGES),
    },
  });
  return code;
}
