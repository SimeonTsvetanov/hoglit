// The dress of the pages against what a book brings itself: colours, margins, and its whole style.
import type { PageDress } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, numbered, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 500 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const NIGHT = { paperColour: "#100b13", textColour: "#cdc2bc", linkColour: "#e8a877" };
const INK = "rgb(205, 194, 188)";

const wear = (page: Page, change: Partial<PageDress>): Promise<void> =>
  page.evaluate(
    (own) => window.bookPages.openedPages().wear({ ...window.bookPages.plainDress, ...own }),
    change,
  );

/** Returns one style of each paragraph on the page. */
const stylesOf = (page: Page, property: string): Promise<readonly string[]> =>
  page.evaluate((name) => {
    const paragraphs = [...window.bookPages.shownPage().querySelectorAll("p")];
    return paragraphs.map((one) => getComputedStyle(one).getPropertyValue(name));
  }, property);

test("a colour of the book stays where it can be read, and gives way to the ink of the page where not", async ({
  page,
}) => {
  await showChapter(
    page,
    chapterOf(
      `<p>1</p><p class="dark">2</p><p style="color: rgb(255, 220, 90)">3</p><p><font class="old" color="#111111">4</font></p>
       <p style="color: rgba(0, 0, 0, 0.8); background-color: white">5</p>`,
      "<style>body { background: white } .dark { color: rgb(20, 20, 90) !important }</style>",
    ),
  );
  expect((await stylesOf(page, "color"))[1]).toBe("rgb(20, 20, 90)"); // on white
  await wear(page, NIGHT);
  expect(await stylesOf(page, "color")).toEqual([INK, INK, "rgb(255, 220, 90)", INK, INK]);
  expect(new Set(await stylesOf(page, "background-color"))).toEqual(new Set(["rgba(0, 0, 0, 0)"]));
  const { font, ground } = await page.evaluate(() => {
    const frame = window.bookPages.shownPage();
    const coloured = frame.querySelector(".old") ?? frame.body;
    return {
      font: getComputedStyle(coloured).color,
      ground: getComputedStyle(frame.documentElement).backgroundColor,
    };
  });
  expect({ font, ground }).toEqual({ font: INK, ground: "rgb(16, 11, 19)" });
  await wear(page, {});
  expect((await stylesOf(page, "color"))[1]).toBe("rgb(20, 20, 90)"); // and back again
});

test("the text keeps the margins of the dress on both sides", async ({ page }) => {
  await showChapter(page, numbered(2_000));
  for (const margins of [12, 60]) {
    await wear(page, { margins });
    const width = await page.evaluate(
      () => window.bookPages.shownPage().body.getClientRects()[0]?.width ?? 0,
    );
    expect(Math.abs(width - (412 - 2 * margins))).toBeLessThan(2);
  }
});

test("a reader who wants whole words gets them, also where the book asks for divided ones", async ({
  page,
}) => {
  const style = "<style>p { hyphens: auto !important }</style>";
  await showChapter(page, numbered(200).replace("<body>", `${style}<body>`));
  expect((await stylesOf(page, "hyphens"))[0]).toBe("auto");
  await wear(page, { usesHyphens: false });
  expect((await stylesOf(page, "hyphens"))[0]).toBe("none");
  await wear(page, {});
  expect((await stylesOf(page, "hyphens"))[0]).toBe("auto");
});

test("without the style of the book its text stands in ours, at the same place, and comes back", async ({
  page,
}) => {
  const style = "<style>p { text-indent: 40px; line-height: 3 }</style>";
  await showChapter(page, numbered(2_000).replace("<body>", `${style}<body>`));
  await page.evaluate(() => window.bookPages.turn("forward"));
  const firstWord = () => page.evaluate(() => window.bookPages.shownWords()[0]);
  // The place is the beginning of the sentence in which the page begins. Without a full stop that is a whole paragraph of 50.
  const word = String(Math.floor(Number(await firstWord()) / 50) * 50);
  expect(Number(word)).toBeGreaterThan(0);
  expect((await stylesOf(page, "text-indent"))[0]).toBe("40px");
  await wear(page, { usesPublisherStyle: false });
  expect((await stylesOf(page, "text-indent"))[0]).toBe("0px");
  expect(await firstWord()).toBe(word);
  await wear(page, {});
  expect((await stylesOf(page, "text-indent"))[0]).toBe("40px");
  expect(await firstWord()).toBe(word);
});
