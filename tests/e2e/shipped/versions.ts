// Two versions of the built app and a server that can go from one to the other, as a release does.
import { existsSync } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, type Plugin } from "vite";
import type { Locator, Page } from "@playwright/test";
import { RUN } from "../support/run-settings.ts";
import { expect } from "../support/test.ts";

const APP = fileURLToPath(new URL("../../../app", import.meta.url));

/** The version that ships, already built for the other tests. */
export const TODAY: string = RUN.shippedApp.folder;

/** Builds the app with these plugins beside its own, into a folder of its own, and returns the folder. */
export async function buildVersion(plugins: readonly Plugin[]): Promise<string> {
  // Playwright sets it to "test", and Vite would then build in the code that only a developer sees.
  process.env["NODE_ENV"] = "production";
  const outDir = await mkdtemp(join(tmpdir(), "version-"));
  await build({
    root: APP,
    logLevel: "error",
    build: { outDir, emptyOutDir: true },
    plugins: [...plugins],
  });
  return outDir;
}

/**
 * Makes the next version out of a build: in it the English word files say "Home 2" and "Settings 2", so that a test sees of
 * which version a screen is.
 */
export const WORDS_OF_TOMORROW: Plugin = {
  name: "words-of-tomorrow",
  enforce: "pre",
  transform: (code, id) =>
    id.endsWith("/words/en.json") ? code.replace(/"(Home|Settings)"/g, '"$1 2"') : undefined,
};

/** A folder without files, for a server that does not have what it is asked for. */
export const NOWHERE = "/nowhere";

/** The types without which a browser refuses a file. */
const TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

/**
 * The browser's own cache may keep the page, so that a worker which takes an old page from there is found out. It may keep
 * no part: it would hand an old window its old part, and nobody would see that the worker no longer has it.
 */
const cacheRule = (path: string): string => (path === "/" ? "max-age=600" : "no-store");

/** A running server. */
interface VersionServer {
  /** Its address, without a slash at the end. */
  readonly address: string;
  /**
   * Returns the folder that answers a path. A test replaces it to make a release. `isVisit` says that a window asks for a
   * page; the service worker asks for the same path when it keeps the app.
   */
  serve: (path: string, isVisit: boolean) => string;
  /** Says for which files the connection breaks in the middle. */
  breaksAt: (path: string) => boolean;
  readonly close: () => void;
}

/** Starts a server that answers every request from `folder`, until a test replaces `serve`. */
export async function startServer(folder: string): Promise<VersionServer> {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const isVisit = request.headers["sec-fetch-mode"] === "navigate";
    const file = join(running.serve(pathname, isVisit), pathname.replace(/\/$/, "/index.html"));
    if (!existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    const type = TYPES[extname(file)] ?? "application/octet-stream";
    response.writeHead(200, { "content-type": type, "cache-control": cacheRule(pathname) });
    readFile(file).then(
      (content) => {
        if (!running.breaksAt(pathname)) response.end(content);
        else response.write(content.subarray(0, content.length / 2), () => response.destroy());
      },
      // The test is over, and its version was deleted while a window still asked for files.
      () => response.destroy(),
    );
  });
  const running: VersionServer = {
    address: "",
    serve: () => folder,
    breaksAt: () => false,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
  await new Promise<void>((resolve) => server.listen(0, "localhost", resolve));
  // because a server that listens on a port has an address of this form
  const { port } = server.address() as AddressInfo;
  return Object.assign(running, { address: `http://localhost:${String(port)}` });
}

/** The parts that come right behind the first screen (`isForEverybody` in app/vite.config.ts), by the name of their main file. */
const FOR_EVERYBODY = [
  "backup",
  "bringing",
  "help",
  "import",
  "lookup",
  "notes",
  "open-pages",
  "readaloud",
  "search",
  "settings",
];

/** Waits until the service worker has kept the whole app and answers for this page. */
export async function waitUntilKept(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => page.evaluate(listPartsForEverybody)).toEqual(FOR_EVERYBODY);
}

/** Runs in the page. Lists the parts for everybody (`isForEverybody` in app/vite.config.ts) that are kept: they come right behind the first screen. */
async function listPartsForEverybody(): Promise<readonly string[]> {
  const stores = await Promise.all((await caches.keys()).map((name) => caches.open(name)));
  const kept = (await Promise.all(stores.map((store) => store.keys()))).flat();
  const names = kept.map(
    ({ url }) =>
      /\/assets\/(backup|bringing|help|import|lookup|notes|open-pages|readaloud|search|settings)-[\w-]{8}\.js$/.exec(
        url,
      )?.[1],
  );
  return [...new Set(names.filter((name) => name !== undefined))].toSorted();
}

/** The title of the shelf. For a new reader the first run lies over it. */
export const titleOf = (page: Page): Locator => page.locator('[data-screen="main.shelf"] h1');
