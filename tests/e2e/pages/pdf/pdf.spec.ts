// The engine for PDF: the promises of every opener, what it draws, and what it finds in a page.
import type { Page } from "@playwright/test";
import { OPENER_KIT } from "@app/core/contracts/kit";
import { makeFb2, makePdf, makePage, packZip, type PdfParts, readBook } from "@app/samples";
import { expect, test } from "../../support/test.ts";
import type { GivenPdfs } from "./page.ts";

const asText = (file: Uint8Array | string): string => Buffer.from(file).toString("base64");

const BOOK: PdfParts = {
  title: "The sea",
  author: "Mira Hill; Ivo Penev",
  language: "en",
  pages: [
    [
      "Chapter one",
      "",
      "The sea was calm, and the light-",
      "house was dark.",
      "",
      "Then a ship came.",
    ],
    ["Chapter two", "", "It was long."],
  ],
  contents: [
    { title: "One", page: 0 },
    { title: "Two", page: 1 },
  ],
  hasScan: true,
};
const SOUND = makePdf(BOOK);
const GIVEN: GivenPdfs = {
  sound: asText(SOUND),
  large: asText(makePdf({ ...BOOK, ballast: 3_000_000 })),
  damaged: asText("%PDF-1.7\nand no more"),
  foreign: [
    asText(readBook("alice")),
    asText(makeFb2({})),
    asText(packZip(new Map([["1.png", makePage({ width: 9, height: 9, colours: [[9, 9, 9]] })]]))),
    asText("A PDF begins with the letters %PDF-1.7 and a number."),
  ],
};

const open = (page: Page, parts: PdfParts) =>
  page.evaluate((file) => window.pdf.open(file), asText(makePdf(parts)));

test.beforeEach(({ page }) => page.goto("/pdf/"));

for (const { promise } of OPENER_KIT) {
  test(`the engine for PDF ${promise}`, ({ page }) =>
    page.evaluate(([one, files]) => window.runPdfPromise(one, files), [promise, GIVEN] as const));
}

test("reads what the file says of itself, its contents and its paragraphs", async ({ page }) => {
  expect(await open(page, BOOK)).toEqual({
    title: "The sea",
    authors: ["Mira Hill", "Ivo Penev"],
    language: "en",
    chapterCount: 3,
    direction: "ltr",
  });
  const { contents, chapters } = await page.evaluate(() => window.pdf.outline());
  expect(contents).toMatchObject([
    { title: "One", chapter: 0, depth: 0 },
    { title: "Two", chapter: 1, depth: 0 },
  ]);
  expect(chapters.at(-1)).toEqual({ characters: 0, words: 0 });
  expect(await page.evaluate(() => window.pdf.textOf(0))).toEqual([
    "Chapter one",
    "The sea was calm, and the lighthouse was dark.",
    "Then a ship came.",
  ]);
});

test("reads and draws a text in Bulgarian, whose letters the file does not bring", async ({
  page,
}) => {
  const full = "ЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖЖ";
  await open(page, { title: "Морето", pages: [Array(22).fill(full) as string[]] });
  expect(await page.evaluate(() => window.pdf.textOf(0))).toEqual([Array(22).fill(full).join(" ")]);
  const drawn = await page.evaluate(() => window.pdf.draw(0, { width: 900, height: 1200 }));
  expect(typeof drawn === "string" ? drawn : Math.max(...drawn.darkness)).toBeGreaterThan(0);
});

test("draws a page as large as its room is, and an old scan without WebAssembly", async ({
  page,
}) => {
  await open(page, BOOK);
  const draw = (width: number, height: number) =>
    page.evaluate((room) => window.pdf.draw(2, room), { width, height });
  expect(await draw(600, 5000)).toEqual({
    width: 600,
    height: 800,
    darkness: [0, 0, 1, 1, 1, 0, 0, 0, 0, 0],
  });
  expect(await draw(5000, 400)).toMatchObject({ width: 300, height: 400 });
  // No canvas of Safari may have more than 4096 by 4096 points.
  const huge = await draw(20_000, 20_000);
  expect(typeof huge === "string" ? 0 : huge.width * huge.height).toBeLessThanOrEqual(4096 * 4096);
});

test("leaves out a picture that would fill the memory, and draws the rest of the book", async ({
  page,
}) => {
  await open(page, { ...BOOK, scanHeight: 80_000_000 / 32 + 1 });
  const draw = (number: number) =>
    page.evaluate((one) => window.pdf.draw(one, { width: 300, height: 400 }), number);
  expect(await draw(2)).toMatchObject({ darkness: Array(10).fill(0) as number[] });
  expect(await draw(0)).toMatchObject({ width: 300, height: 400 });
});

test("goes on when a file is back that could not be reached", async ({ page }) => {
  // The page is so long that nobody reads its middle before it is drawn.
  const long = Array(3000).fill("The sea was calm, and the ship long.") as string[];
  await open(page, { pages: [["One"], long, ["Three"]] });
  const draw = () => page.evaluate(() => window.pdf.draw(1, { width: 30, height: 40 }));
  await page.evaluate(() => {
    window.pdf.setFileGone(true);
  });
  expect(await draw()).toBe("STORAGE_BLOCKED");
  await page.evaluate(() => {
    window.pdf.setFileGone(false);
  });
  expect(await draw()).toMatchObject({ width: 30, height: 40 });
});

test("says that a file asks for a password, and which way a manga goes", async ({ page }) => {
  expect(await open(page, { pages: [["One"]], isLocked: true })).toBe("READER_FILE_PASSWORD");
  expect(await open(page, { pages: [["One"]], isRightToLeft: true })).toMatchObject({
    direction: "rtl",
    title: "",
    authors: [],
  });
});
