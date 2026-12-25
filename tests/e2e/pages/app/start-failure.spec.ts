// What the reader sees when something could not be read at the start: a note above the screens, and still the app.
import { APP_LANGUAGES, type AppLanguage } from "@app/core/contracts";
import { SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { setWindow } from "../../support/windows.ts";

/** What the first sentence of STORAGE_BLOCKED says in each language. */
const SENTENCE = {
  en: /cannot save/,
  bg: /не може да запази/,
} as const satisfies Record<AppLanguage, RegExp>;

for (const language of APP_LANGUAGES) {
  test.describe(language, () => {
    test.use({ locale: language });
    test("a storage that refuses is told once, above a shelf one can use, until it is closed", async ({
      page,
    }) => {
      // The note has to leave room for the shelf there too.
      await setWindow(page, SMALLEST_WINDOW.shape);
      await page.goto("/app/?blocked#main.shelf");
      const note = page.getByRole("alert");
      const shelf = page.locator('[data-screen="main.shelf"]');
      await expect(note).toHaveCount(1);
      // The sentence, then the next step.
      await expect(note.getByRole("paragraph")).toHaveText([SENTENCE[language], /\S/]);
      // Where the hedgehog cannot be read either, its line still holds a title.
      const top = shelf.getByRole("button", { name: /^(Your hedgehog|Твоят таралеж)$/ });
      await expect(top).toBeInViewport();

      // The note stands on no screen, so the matrix does not see it.
      await loadBrowserChecks(page);
      await runChecks(DRAWING_CHECKS, note, "the note");
      await runChecks(DRAWING_CHECKS, shelf, "the shelf below it");

      await note.getByRole("button").click();
      await expect(note).toHaveCount(0);
      await expect(top).toBeVisible();
    });
  });
}
