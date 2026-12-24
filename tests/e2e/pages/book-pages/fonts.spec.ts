// The font of the dress on the page, the letters of a Bulgarian book, and where words are divided.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { takePicture } from "../../support/windows.ts";
import { chapterOf, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 500 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const PACKAGES = new URL("../../../../app/node_modules/@fontsource-variable/", import.meta.url);

/** Dresses the pages in one of the reading fonts, from its real Cyrillic files. */
async function wearFont(page: Page, font: string, usesPublisherStyle = true): Promise<void> {
  const files = (["normal", "italic"] as const).map((style) => ({
    style,
    file: readFileSync(
      fileURLToPath(new URL(`${font}/files/${font}-cyrillic-wght-${style}.woff2`, PACKAGES)),
    ).toString("base64"),
  }));
  await page.evaluate(
    async (given) => {
      const read = (file: string) => Uint8Array.from(atob(file), (sign) => sign.charCodeAt(0));
      await window.bookPages.openedPages().wear({
        ...window.bookPages.plainDress,
        size: 28,
        usesPublisherStyle: given.usesPublisherStyle,
        font: {
          name: given.font,
          files: given.files.map(({ style, file }) => ({
            style,
            weight: "400 700",
            bytes: read(file),
          })),
        },
      });
    },
    { font, files, usesPublisherStyle },
  );
}

/** Returns a style of each paragraph on the page. */
const stylesOf = (page: Page, property: string): Promise<readonly string[]> =>
  page.evaluate(
    (name) =>
      [...window.bookPages.shownPage().querySelectorAll("p")].map((one) =>
        getComputedStyle(one).getPropertyValue(name),
      ),
    property,
  );

test("the font of the reader stands where the book names none, and everywhere without the book's own style", async ({
  page,
}) => {
  const styles = "<style>.a { font-family: serif } .b { font-family: Bookish, serif }</style>";
  const texts = `<p>1</p><p class="a">2</p><p class="b">3</p><p style="font: 12px monospace">4</p>`;
  await showChapter(page, chapterOf(texts, styles));
  await wearFont(page, "lora");
  expect(await stylesOf(page, "font-family")).toEqual([
    "lora, serif",
    "lora, serif",
    "Bookish, lora, serif",
    "monospace",
  ]);
  await wearFont(page, "lora", false);
  expect(new Set(await stylesOf(page, "font-family"))).toEqual(new Set(["lora, serif"]));
});

for (const font of ["source-serif-4", "merriweather", "lora", "sofia-sans"]) {
  test(`a Bulgarian book has Bulgarian letters in ${font}`, async ({ page }) => {
    const pictures: Buffer[] = [];
    for (const language of ["bg", "ru", "bg"]) {
      const text = "<p>Жълтата дюля, <i>къща, лук</i></p>";
      await showChapter(page, chapterOf(text).replace("<html", `<html lang="${language}"`));
      await wearFont(page, font);
      expect(await stylesOf(page, "font-family")).toEqual([`${font}, serif`]);
      const picture = await takePicture(page);
      pictures.push(picture);
    }
    const [bulgarian, russian, again] = pictures;
    expect(again?.equals(bulgarian ?? Buffer.of())).toBe(true); // so a difference is one of the letters
    expect(russian?.equals(bulgarian ?? Buffer.of())).toBe(false);
  });
}

test("a Bulgarian book that says it is English gets the language of its letters, and a quotation keeps its own", async ({
  page,
}) => {
  const text = "Всеки човек има право на всички права, провъзгласени в тази Декларация. ".repeat(6);
  const chapter = chapterOf(
    `<h1>Глава</h1><p lang="en-US">${text}</p><p lang="en">All human beings</p><p lang="ru">Все люди</p>`,
  ).replace("<html", '<html lang="en"');
  await showChapter(page, chapter);
  const said = await page.evaluate(() => {
    const { documentElement: root } = window.bookPages.shownPage();
    return [root, ...root.querySelectorAll("p")].map((one) => one.getAttribute("lang"));
  });
  expect(said).toEqual(["bg", null, "en", "ru"]);
  expect(new Set(await stylesOf(page, "hyphens"))).toEqual(new Set(["auto"]));
});
