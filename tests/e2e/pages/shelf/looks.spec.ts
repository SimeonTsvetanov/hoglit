// A full shelf before the checks of the screen matrix, which itself sees only an empty one: every colour of a drawn cover,
// long titles, pictures, and the answers of an import.
import { APP_LANGUAGES } from "@app/core/contracts";
import { FIELD_COUNT } from "../../../../app/src/shell/look/drawn-cover.ts";
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks, SCREEN_CHECKS } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow, TEST_WINDOWS } from "../../support/windows.ts";
import { answersOn, letter, pick, sample } from "../../support/given-files.ts";
import { type BookToPut, fillShelf } from "./shelf.ts";

const LONG_TITLE =
  "Необикновените приключения на един беден, но много любопитен таралеж из градините на стария град";

const BOOKS: readonly BookToPut[] = [
  {
    id: "read",
    title: LONG_TITLE,
    authors: ["Неизвестен автор", "Още един човек"],
    language: "bg",
    place: { progress: 0.4, movedAt: 9 },
  },
  { id: "picture", title: "Magi", cover: { width: 600, height: 900, number: 1 }, addedAt: 8 },
  { id: "square", title: "Garden", cover: { width: 800, height: 800, number: 2 }, addedAt: 7 },
  // Ids that follow each other give colours that do: a long title on each, down to where the sun stands.
  ...Array.from({ length: FIELD_COUNT }, (_, number) => ({
    id: `long${String(number)}`,
    title: LONG_TITLE,
    authors: ["Алеко Константинов"],
    language: "bg",
  })),
  ...["Под игото", "Франкенщайн", "The Gift of the Magi", "1984", "Walden"].map((title, index) => ({
    id: `short${String(index)}`,
    title,
    authors: ["Алеко Константинов"],
    language: "bg",
    place: { progress: index / 6, movedAt: index },
  })),
];

/** The least room, the usual, and a wide page. The other windows of the matrix lie between them. */
const WINDOWS = TEST_WINDOWS.filter(({ name }) =>
  ["smallest phone", "phone", "open Fold", "lying tablet"].includes(name),
);

test.describe("a full shelf", () => {
  // The longer words, and the hedgehog at home: whoever opens the app is greeted first, over everything that is measured here.
  test.use({ locale: "bg", contextOptions: { reducedMotion: "reduce" } });
  for (const look of LOOKS) {
    for (const window of WINDOWS) {
      test(`${look}, ${window.name}`, async ({ page }) => {
        test.setTimeout(90_000); // because every text is compared with the picture behind it, and here are many
        await setWindow(page, window.shape);
        const shelf = await fillShelf(page, BOOKS);
        await page.evaluate((one) => (document.documentElement.dataset["look"] = one), look);
        // A picture is read when its cover comes near the window.
        await shelf.locator('[data-book="square"]').scrollIntoViewIfNeeded();
        await expect(shelf.locator("[data-book] .library-cover:has(img)")).toHaveCount(2);
        await loadBrowserChecks(page);
        for (const size of window === SMALLEST_WINDOW ? [115, 200] : [115]) {
          await setTextSize(page, size);
          await runChecks(DRAWING_CHECKS, shelf, `text at ${String(size)} %`);
        }
        await setTextSize(page, 100);
        await runChecks(SCREEN_CHECKS, shelf, "in use");
        // One answer of each kind, with its buttons. They lie over the shelf until the reader takes them away, so only
        // they are looked at; what stands above them is a matter of in-sight.spec.ts.
        await pick(page, [sample("alice"), letter(), sample("alice")]);
        await expect(answersOn(shelf)).toHaveCount(2);
        const { focusRing } = SCREEN_CHECKS;
        const panel = shelf.locator(".library-import");
        await runChecks({ ...DRAWING_CHECKS, focusRing }, panel, "after an import");
      });
    }
  }
});

for (const language of APP_LANGUAGES) {
  test.describe(language, () => {
    test.use({ locale: language });
    // Not seen by the checks above: a broken word is no text that is cut.
    for (const [window, textSize] of [
      [SMALLEST_WINDOW.shape, 100],
      [PHONE, 125],
    ] as const) {
      test(`the word on the button to go on is not broken, ${String(window.width)} px, text at ${String(textSize)} %`, async ({
        page,
      }) => {
        await setWindow(page, window);
        const place = { progress: 0.4, movedAt: 1 };
        const shelf = await fillShelf(page, [{ id: "walden", title: "Walden", place }]);
        await setTextSize(page, textSize);
        const lines = await shelf.locator(".library-continue .button").evaluate((button) => {
          const word = document.createRange();
          word.selectNodeContents(button.lastChild ?? button); // without the drawing before it
          return word.getClientRects().length;
        });
        expect(lines).toBe(1);
      });
    }
  });
}

test("the rows stand in line whatever the length of a title, with the dots always at the same place", async ({
  page,
}) => {
  await setWindow(page, PHONE);
  const titles = [LONG_TITLE, "1984", "Под игото"];
  const shelf = await fillShelf(
    page,
    titles.map((title, index) => ({ id: String(index), title, language: "bg" })),
  );
  const places = await shelf.locator(".library-book").evaluateAll((books) =>
    books.map((book) => {
      const { left, top, height } = book.getBoundingClientRect();
      const dots = book.querySelector(".library-more")?.getBoundingClientRect() ?? new DOMRect();
      return { top, form: [height, dots.left - left, dots.top - top].map(Math.round) };
    }),
  );
  expect(new Set(places.map(({ form }) => String(form))).size).toBe(1);
  expect(places[0]?.top).toBe(places[1]?.top); // both beside the empty book

  // What is cut on the shelf can be read whole on the sheet of the book.
  await shelf.locator('[data-book="0"]').getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("region", { name: LONG_TITLE })).toBeVisible();
});
