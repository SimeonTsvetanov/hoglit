// The parts of the app that are kept when they are first used, in two versions of the built app. Two made-up fonts stand in
// for the reading fonts, because no release has changed one yet; a real one is tried in first-book.spec.ts. The privacy page is such a part too: privacy.spec.ts. How the service worker
// decides is tested without a browser in app/test/later-parts.test.ts.
import { readdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import type { Plugin } from "vite";
import { expect, test } from "../support/test.ts";
import {
  buildVersion,
  startServer,
  titleOf,
  waitUntilKept,
  WORDS_OF_TOMORROW,
} from "./versions.ts";

/** Real font files that the app does not ship: the letters of other languages in its own font, the lightest ones. */
const LETTERS = fileURLToPath(
  new URL("../../../node_modules/@fontsource-variable/sofia-sans/files/", import.meta.url),
);

/**
 * Adds a font as a part of its own. It writes by hand what `keepLater` (app/build/later-parts.ts) returns, because the
 * TypeScript project of these tests cannot import app/build. File of the part → file of the package.
 */
function addFont(name: string, files: Readonly<Record<string, string>>): Plugin {
  return {
    name: `keep-later-${name}`,
    api: { laterPart: { name, files: new RegExp(`^/assets/${name}-`) } },
    async buildStart() {
      for (const [file, source] of Object.entries(files)) {
        this.emitFile({
          type: "asset",
          name: `${name}-${file}.woff2`,
          source: await readFile(join(LETTERS, `sofia-sans-${source}.woff2`)),
        });
      }
    },
  };
}

/** The same in both versions. */
const STEADY = addFont("steady", {
  upright: "cyrillic-ext-wght-normal",
  italic: "cyrillic-ext-wght-italic",
});

let today = "";
let tomorrow = "";
test.beforeAll(async () => {
  today = await buildVersion([STEADY, addFont("changing", { latin: "greek-wght-normal" })]);
  tomorrow = await buildVersion([
    STEADY,
    addFont("changing", { latin: "greek-wght-italic" }),
    WORDS_OF_TOMORROW,
  ]);
});
test.afterAll(async () => {
  for (const folder of [today, tomorrow]) await rm(folder, { recursive: true });
});

/** Returns the address of a font file in a version: its name holds a hash of its content. */
async function addressOf(version: string, name: string): Promise<string> {
  const file = (await readdir(join(version, "assets"))).find((one) => one.startsWith(`${name}-`));
  if (file === undefined) throw new Error(`The build has no font file ${name}.`);
  return `/assets/${file}`;
}

/** Uses a font as a style file would, and says whether it came. */
const loadFont = (page: Page, address: string): Promise<boolean> =>
  page.evaluate(
    (one) =>
      new FontFace("Made up", `url("${one}")`).load().then(
        () => true,
        () => false,
      ),
    address,
  );

/** Counts the files that lie in the stores of a part. */
const countKept = (page: Page, part: string): Promise<number> =>
  page.evaluate(async (name) => {
    const stores = (await caches.keys()).filter((store) => store.includes(`:part:${name}:`));
    const files = await Promise.all(stores.map(async (store) => (await caches.open(store)).keys()));
    return files.flat().length;
  }, part);

/** Opens the app of today, waits until it is kept, and notes from then on what the server is asked for. */
async function openToday(page: Page) {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  const server = await startServer(today);
  await page.goto(`${server.address}/#main.shelf`);
  await waitUntilKept(page);
  const asked: string[] = [];
  server.serve = (path) => {
    asked.push(path);
    return today;
  };
  return { server, asked };
}

test("a font that was used once is there without a connection, with all its files; another one is not", async ({
  page,
}) => {
  const { server, asked } = await openToday(page);
  const upright = await addressOf(today, "steady-upright");
  const italic = await addressOf(today, "steady-italic");
  expect(await countKept(page, "steady")).toBe(0);

  expect(await loadFont(page, upright)).toBe(true);
  const askedFonts = asked.filter((path) => path.endsWith(".woff2"));
  expect(askedFonts.toSorted()).toEqual([italic, upright]);
  server.close();
  await page.reload();
  await expect(titleOf(page)).toHaveText("Home");
  expect(await loadFont(page, upright)).toBe(true);
  expect(await loadFont(page, italic)).toBe(true);
  expect(await loadFont(page, await addressOf(today, "changing-latin"))).toBe(false);
});

for (const arrival of ["has come", "is still on its way"] as const) {
  test(`a font that ${arrival} when the service worker begins is kept all the same`, async ({
    page,
  }) => {
    const server = await startServer(today);
    const upright = await addressOf(today, "steady-upright");
    // It sees what the page asks for without the worker, and nothing of what the worker itself fetches.
    await page.route(`**${upright}`, async (route) => {
      if (arrival === "is still on its way") await waitUntilKept(page);
      await route.continue();
    });
    await page.addInitScript((address) => {
      void new FontFace("Made up", `url("${address}")`).load();
    }, upright);
    await page.goto(`${server.address}/#main.shelf`);
    await waitUntilKept(page);
    await expect.poll(() => countKept(page, "steady")).toBe(2);
    server.close();
  });
}

test("after an update both fonts are there without a connection, and only the changed one was fetched", async ({
  page,
}) => {
  const { server } = await openToday(page);
  for (const name of ["steady-upright", "changing-latin"]) {
    expect(await loadFont(page, await addressOf(today, name))).toBe(true);
  }
  const asked: string[] = [];
  server.serve = (path) => {
    asked.push(path);
    return tomorrow;
  };
  await page.reload();
  await page.getByRole("button", { name: "Update" }).press("Enter");
  await expect(titleOf(page)).toHaveText("Home 2");
  expect(asked.filter((path) => path.includes("steady"))).toEqual([]);

  server.close();
  await page.reload();
  await expect(titleOf(page)).toHaveText("Home 2");
  expect(await loadFont(page, await addressOf(tomorrow, "steady-italic"))).toBe(true);
  expect(await loadFont(page, await addressOf(tomorrow, "changing-latin"))).toBe(true);
  // Nobody has the old one any more: neither its store nor the new one's.
  expect(await loadFont(page, await addressOf(today, "changing-latin"))).toBe(false);
  expect(await countKept(page, "changing")).toBe(1);
});

test("a connection that breaks in the middle leaves nothing half kept, and the next use tries again", async ({
  page,
}) => {
  const { server } = await openToday(page);
  const upright = await addressOf(today, "steady-upright");
  const italic = await addressOf(today, "steady-italic");
  server.breaksAt = (path) => path === italic;
  expect(await loadFont(page, upright)).toBe(true); // the reader has it all the same, from the network
  expect(await countKept(page, "steady")).toBe(0);

  server.breaksAt = () => false;
  expect(await loadFont(page, upright)).toBe(true);
  expect(await countKept(page, "steady")).toBe(2);
  server.close();
});

test("a device without room for a font still shows it while there is a connection", async ({
  page,
  context,
}) => {
  const { server } = await openToday(page);
  const devTools = await context.newCDPSession(page);
  await devTools.send("Storage.overrideQuotaForOrigin", {
    origin: server.address,
    quotaSize: 1000,
  });
  const upright = await addressOf(today, "steady-upright");
  expect(await loadFont(page, upright)).toBe(true);
  expect(await countKept(page, "steady")).toBe(0);
  await devTools.send("Storage.overrideQuotaForOrigin", { origin: server.address });
  expect(await loadFont(page, upright)).toBe(true);
  expect(await countKept(page, "steady")).toBe(2);
  server.close();
});
