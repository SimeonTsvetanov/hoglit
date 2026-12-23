// Two versions of the built app and a server that can go from one to the other, as a release does.
import { existsSync } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { RUN } from "../support/run-settings.ts";

const APP = fileURLToPath(new URL("../../../app", import.meta.url));

/** The version that ships, already built for the other tests. */
export const TODAY: string = RUN.shippedApp.folder;

/**
 * Builds the next version into a folder of its own and returns the folder. In it the English word files say "Shelf 2" and
 * "Settings 2", so that a test sees of which version a screen is.
 */
export async function buildTomorrow(): Promise<string> {
  // Playwright sets it to "test", and Vite would then build in the code that only a developer sees.
  process.env["NODE_ENV"] = "production";
  const outDir = await mkdtemp(join(tmpdir(), "tomorrow-"));
  await build({
    root: APP,
    logLevel: "error",
    build: { outDir, emptyOutDir: true },
    plugins: [
      {
        name: "words-of-tomorrow",
        enforce: "pre",
        transform: (code, id) =>
          id.endsWith("/words/en.json") ? code.replace(/"(Shelf|Settings)"/g, '"$1 2"') : undefined,
      },
    ],
  });
  return outDir;
}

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
  /** Returns the folder that answers a path. A test replaces it to make a release. */
  serve: (path: string) => string;
  readonly close: () => void;
}

/** Starts a server that answers every request from `folder`, until a test replaces `serve`. */
export async function startServer(folder: string): Promise<VersionServer> {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const file = join(running.serve(pathname), pathname.replace(/\/$/, "/index.html"));
    if (!existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    const type = TYPES[extname(file)] ?? "application/octet-stream";
    response.writeHead(200, { "content-type": type, "cache-control": cacheRule(pathname) });
    void readFile(file).then((content) => response.end(content));
  });
  const running: VersionServer = {
    address: "",
    serve: () => folder,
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
