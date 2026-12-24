// Settings in the running app: its sections come and go with their modules. Which ones it lists, and in what order, is
// tested without a browser in app/src/features/settings/list-sections.test.ts.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

const settings = (page: Page) => page.locator('[data-screen="main.settings"]');
const title = (page: Page) => page.getByRole("heading", { level: 1 });

/** Opens Settings from the shelf, as a reader who has finished the first run does. */
async function openSettings(page: Page, search = ""): Promise<void> {
  await page.goto(`/prepared-app/${search}#main.shelf`);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(settings(page).locator("h1")).toBeFocused();
}

test("the language is chosen in its own section, in every open screen, and is kept", async ({
  page,
}) => {
  await openSettings(page);
  const section = settings(page).getByRole("region", { name: "Language" });
  await expect(section.getByRole("heading", { level: 2, name: "Language" })).toBeVisible();
  await expect(settings(page)).not.toContainText("There is nothing to set here yet.");
  await section.getByRole("button", { name: "Български" }).click();
  await expect(settings(page).locator("h1")).toHaveText("Настройки");
  await expect(page.locator('[data-screen="main.shelf"] h1')).toHaveText("Рафт");

  await page.reload();
  await expect(settings(page).locator("h1")).toHaveText("Настройки");
  await expect(page.getByRole("button", { name: "Български" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a section that does not load says so in its place, and can be tried again", async ({
  page,
}) => {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  const file = /assets\/language-section-.*\.js/;
  await page.route(file, (route) => route.abort());
  await openSettings(page);
  await expect(settings(page).getByRole("alert")).toContainText("did not open");
  await expect(settings(page).getByRole("button", { name: "Close" })).toBeVisible();
  await page.unroute(file);
  await settings(page).getByRole("button", { name: "Try again" }).click();
  await expect(settings(page).getByRole("region", { name: "Language" })).toBeVisible();
  await expect(settings(page).getByRole("alert")).toHaveCount(0);
});

test("without any section Settings says that there is nothing to set", async ({ page }) => {
  await openSettings(page, "?without=feature.onboarding&without=feature.help");
  await expect(settings(page)).toContainText("There is nothing to set here yet.");
  await expect(settings(page).locator("[data-part]")).toHaveCount(1); // the screen itself
});

test("a build without Settings has no button that leads there", async ({ page }) => {
  await page.goto("/prepared-app/?without=feature.settings#main.shelf");
  await expect(title(page)).toHaveText("Shelf");
  await expect(page.getByRole("button")).toHaveText(["Add"]);
});

// On the test page `app`, the only one that can use the release switch: here a module can only be missing from the
// build.
test("with onboarding switched off the app opens on the shelf, and Settings has no gap", async ({
  page,
}) => {
  await page.goto("/app/?off=feature.onboarding");
  await expect(title(page)).toHaveText("Shelf");
  await page.getByRole("button", { name: "Settings" }).click();
  // First the section, which loads after the screen: a count that looks earlier would miss one too many.
  await expect(settings(page).getByRole("region", { name: "Privacy" })).toBeVisible();
  await expect(settings(page).locator("[data-part]")).toHaveCount(2); // the screen itself and Privacy
});
