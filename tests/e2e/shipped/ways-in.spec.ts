// AC-04: every kind of book by every way into the app as it ships, three times four. Each file has the wrong name at its end,
// because the app looks at what is inside, and each is kept as it came, byte for byte.
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page, TestInfo } from "@playwright/test";
import { type FileToPick, pick, sample } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { dropFromOutside } from "../support/outside-drag.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const KINDS = [
  { kind: "an EPUB 2", name: "magi", title: "The Gift of the Magi" },
  { kind: "an EPUB 3", name: "alice", title: "Alice's Adventures in Wonderland" },
  { kind: "a KEPUB", name: "chestnut-yard-kepub", title: "Дворът с кестена" },
] as const;

/** Brings the book to the app. Returns the window in which it then has to stand on the shelf. */
type WayIn = (page: Page, book: FileToPick, testInfo: TestInfo) => Promise<Page>;

const WAYS: Readonly<Record<string, WayIn>> = {
  "the file window": async (page, book) => {
    await pick(page, [book]);
    return page;
  },
  "a drop": async (page, { name, buffer }, testInfo) => {
    const path = testInfo.outputPath(name);
    await writeFile(path, buffer);
    await dropFromOutside(page, { paths: [path] }, page.locator("body"));
    return page;
  },
  // A form that posts to the address in the manifest is what the browser sends when another app shares.
  "a share from another app": async (page, book) => {
    const address = new URL("/share", page.url()).href;
    const other = await page.context().newPage();
    await page.close();
    await other.setContent(
      `<form method="post" enctype="multipart/form-data" action="${address}">` +
        `<input type="file" name="files" multiple><button>Share</button></form>`,
    );
    await other.locator("input").setInputFiles([book]);
    await other.getByRole("button", { name: "Share" }).click();
    await other.getByRole("alertdialog").getByRole("button", { name: "Add" }).click();
    return other;
  },
  // The queue of a tab stays empty: this one gives the page what an installed app gets.
  '"open with"': async (page, { name, buffer }) => {
    await page.addInitScript(
      ([fileName, bytes]) => {
        const file = new File([Uint8Array.from(bytes)], fileName);
        const handle = { name: fileName, getFile: () => Promise.resolve(file) };
        const setConsumer = (take: (launch: object) => void): void => {
          take({ files: [handle] });
        };
        Object.defineProperty(window, "launchQueue", { value: { setConsumer } });
      },
      [name, [...buffer]] as const,
    );
    await page.reload();
    return page;
  },
};

/** Returns the names of the kept files, each beside the fingerprint of what is really in it. */
const readKept = (page: Page) =>
  page.evaluate(async (folder) => {
    const own = await (await navigator.storage.getDirectory()).getDirectoryHandle(folder);
    const files = await own.getDirectoryHandle("files");
    const kept: { name: string; fingerprint: string }[] = [];
    for await (const [name, handle] of files.entries()) {
      const bytes = await (await (handle as FileSystemFileHandle).getFile()).arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const fingerprint = [...hash].map((byte) => byte.toString(16).padStart(2, "0")).join("");
      kept.push({ name, fingerprint });
    }
    return kept;
  }, INTERNAL_ID);

for (const { kind, name, title } of KINDS) {
  for (const [way, bring] of Object.entries(WAYS)) {
    test(`${kind} comes in by ${way}`, async ({ page }, testInfo) => {
      await page.goto("/");
      await passFirstRunByHand(page);
      await waitUntilKept(page);
      const book = { ...sample(name), name: `${name}.pdf` };
      const app = await bring(page, book, testInfo);

      const shelf = shelfOf(app);
      // Two of the ways open the app anew, and a busy computer took more than five seconds for that and the book (2026-12-31).
      await expect(shelf.locator("[data-book]")).toHaveCount(1, { timeout: 15_000 });
      await expect(shelf.getByRole("button", { name: title })).toBeVisible();
      // Its own picture, or the cover that the app draws for a book without one.
      const cover = shelf.locator("[data-book] img, [data-book] .drawn-cover");
      await expect(cover.first()).toBeVisible();
      const fingerprint = createHash("sha256").update(book.buffer).digest("hex");
      expect(await readKept(app)).toContainEqual({ name: fingerprint, fingerprint });
    });
  }
}
