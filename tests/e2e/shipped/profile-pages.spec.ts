// The terms of the profile and the page about deleting it, in the app as it ships: a reader comes to them, can read them without a
// script, and comes from the second one straight to the profile. How they look is tested in privacy.spec.ts, and what they
// say in scripts/public/text-pages.test.ts.
import { APP_LANGUAGES, type AppLanguage, textPagePath } from "@app/core/contracts";
import { expect, test } from "../support/test.ts";

/** What each language calls the things that these tests press and look for. */
const WORDS: Readonly<
  Record<AppLanguage, Readonly<Record<"terms" | "deleting" | "toProfile" | "profile", string>>>
> = {
  en: {
    terms: "Terms of the Hoglit profile",
    deleting: "How to delete your Hoglit profile",
    toProfile: "To my profile",
    profile: "Your profile",
  },
  bg: {
    terms: "Условия за профила в Hoglit",
    deleting: "Как да изтриеш профила си в Hoglit",
    toProfile: "Към профила ми",
    profile: "Твоят профил",
  },
};

for (const language of APP_LANGUAGES) {
  const words = WORDS[language];

  test.describe(language, () => {
    test.use({ locale: language });

    test.describe("with scripts switched off", () => {
      test.use({ javaScriptEnabled: false });

      test("both pages can be read", async ({ page }) => {
        await page.goto(textPagePath("terms", language));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(words.terms);
        await page.goto(textPagePath("delete-profile", language));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(words.deleting);
      });
    });

    test("the profile leads to the terms, and Back opens the profile again", async ({ page }) => {
      await page.goto("/#main.profile");
      const profile = page.locator('[data-screen="main.profile"]');
      await profile.locator(`a[href="${textPagePath("terms", language)}"]`).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(words.terms);
      await page.goBack();
      await expect(profile.locator("h1")).toHaveText(words.profile);
    });

    test("the page about deleting leads straight to the profile", async ({ page }) => {
      await page.goto(textPagePath("delete-profile", language));
      await page.getByRole("link", { name: words.toProfile }).click();
      await expect(page.locator('[data-screen="main.profile"] h1')).toHaveText(words.profile);
    });
  });
}

test("nobody asks our server before the reader signs in", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).host === "api.hoglit.com") asked.push(request.url());
  });
  await page.goto("/#main.profile");
  await expect(page.locator('[data-screen="main.profile"] h1')).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
});
