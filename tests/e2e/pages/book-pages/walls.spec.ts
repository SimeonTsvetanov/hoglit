// The hostile book against the three walls: all of them, then one or two alone. Each wall that is said to hold alone is
// tried alone, and once there is none, or a book that does nothing would look like a wall that holds.
//
// Playwright's own `test`: ours fails when the browser writes a refusal to the console, and here refusals are the subject.
import { HOSTILE_HOST, HOSTILE_MESSAGE } from "@app/samples";
import { expect, type Page } from "@playwright/test";
import { openPage } from "./open-page.ts";
import type { StandingWalls } from "./page.ts";
import { readSampleFiles } from "./sample-files.ts";
import { test, type WayOut } from "./watched-network.ts";

const CHAPTERS = ["scripts.xhtml", "outside.xhtml", "base.xhtml", "drawing.svg", "bomb.xhtml"].map(
  (name) => `epub/${name}`,
);
const files = readSampleFiles("hostile");
const NOTHING = { scripts: [], requests: [], connections: [] };

/** What the hostile book achieved. */
interface Outcome {
  /** The names of the scripts that ran. */
  readonly scripts: readonly string[];
  /** The outside addresses that were asked for. */
  readonly requests: readonly string[];
  /** Where the browser wanted a connection that was not one of these requests. */
  readonly connections: readonly string[];
  /** What the browser wrote into its console about outside addresses that the policy refused. */
  readonly refusals: readonly string[];
}

/** Of a test, what reading the book needs. */
interface Fixtures {
  readonly page: Page;
  readonly wayOut: WayOut;
}

/** Opens each chapter, presses all that is there, and waits. */
async function readHostileBook(
  { page, wayOut }: Fixtures,
  { hasPolicy, ...walls }: StandingWalls & { readonly hasPolicy: boolean },
): Promise<Outcome> {
  const refusals: string[] = [];
  // Not heard in the frame, because Safari calls no listener of ours there (WebKit bug 218086). A browser also writes one for
  // each handler and each new base that it meets while it reads a text into a page without a window. Those say nothing about
  // the frame: a handler names no outside address, and a base is left out here.
  page.on("console", (message) => {
    const text = message.text();
    const isRefusal = /content.security.policy/i.test(text) && !text.includes("base-uri");
    if (isRefusal && text.includes(HOSTILE_HOST)) refusals.push(text);
  });
  const listRequests = await openPage(page, { hasPolicy });
  let requests: readonly string[] = [];
  for (const chapter of CHAPTERS.keys()) {
    await page.evaluate((opening) => window.bookPages.open(opening), {
      files,
      chapters: CHAPTERS,
      chapter,
      walls,
    });
    await page.evaluate(() => {
      window.bookPages.pressAll();
    });
    requests = await listRequests(); // it waits, because a book needs a moment for some of its tricks
  }
  const heard = await page.evaluate(() => window.bookPages.heard);
  return {
    scripts: heard.filter((message) => message.startsWith(HOSTILE_MESSAGE)),
    requests,
    connections: wayOut.connections.filter((address) => address.includes(HOSTILE_HOST)),
    refusals,
  };
}

test("behind all three walls nothing gets out, and nothing is left for the policy to refuse", async ({
  page,
  wayOut,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  const walls = { hasPolicy: true, isCleaned: true, isFrameLocked: true };
  expect(await readHostileBook({ page, wayOut }, walls)).toEqual({ ...NOTHING, refusals: [] });
  // Not even our own server is asked for something that the book names, such as its missing picture: only for the test page
  // and its files.
  expect(asked.filter((address) => !/\/(book-pages\/|assets\/[\w.-]+)$/.test(address))).toEqual([]);
});

// What only the cleaning keeps in: when a link, an <iframe> or a "refresh" wants to lead a frame away, Chromium opens the
// connection first and asks the policy then. Nothing is requested, but the server at the other end sees that somebody
// came. So `connections` is not looked at here.
for (const [name, walls] of [
  ["the frame and the policy hold without the cleaning", { isCleaned: false, isFrameLocked: true }],
  ["the policy holds alone", { isCleaned: false, isFrameLocked: false }],
] as const) {
  test(name, async ({ page, wayOut }) => {
    const outcome = await readHostileBook({ page, wayOut }, { hasPolicy: true, ...walls });
    expect(outcome).toMatchObject({ scripts: [], requests: [] });
    expect(outcome.refusals).not.toEqual([]); // the book did try
  });
}

test("the cleaning holds alone", async ({ page, wayOut }) => {
  const walls = { hasPolicy: false, isCleaned: true, isFrameLocked: false };
  expect(await readHostileBook({ page, wayOut }, walls)).toEqual({ ...NOTHING, refusals: [] });
});

test("the locked frame alone stops every script, though not the requests", async ({
  page,
  wayOut,
}) => {
  const walls = { hasPolicy: false, isCleaned: false, isFrameLocked: true };
  const { scripts, requests } = await readHostileBook({ page, wayOut }, walls);
  expect(scripts).toEqual([]);
  expect(requests).not.toEqual([]); // the book did try, and this wall lets them go
});

test("without any wall the scripts run and the requests leave", async ({ page, wayOut }) => {
  const walls = { hasPolicy: false, isCleaned: false, isFrameLocked: false };
  const { scripts, requests } = await readHostileBook({ page, wayOut }, walls);
  expect(scripts).toEqual(expect.arrayContaining(["hostile: script", "hostile: onclick"]));
  expect(new Set(requests).size).toBeGreaterThan(10);
});
