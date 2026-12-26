// The profile as a reader meets it, against the real server: in, the same on a second device, and out again.
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { namedAs, readFor, shelfOf } from "./kept-reading.ts";
import { openDevice, type OtherSide, startOtherSide } from "./signed-in.ts";

const profile = (page: Page) => page.locator('[data-screen="main.profile"]');
const READING = [readFor(60, 0), readFor(60, 1), readFor(120, 2), namedAs("Thistle")];
const SAME = "You are signed in. This device and your profile are the same.";

let other: OtherSide;
test.beforeEach(async ({ page, baseURL }) => {
  other = await startOtherSide(new URL(baseURL ?? "").origin);
  await other.join(page);
});

async function signIn(page: Page): Promise<void> {
  await openFromMenu(page, "Settings");
  await page.getByRole("button", { name: /^One hedgehog on all your devices/ }).click();
  await profile(page).getByLabel("Your year of birth").fill("1986");
  await profile(page).getByRole("button", { name: "Sign in with Google" }).click();
}

test("a second device has the hedgehog of the first", async ({ page, context }) => {
  await openDevice(page, READING);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();

  const second = await context.newPage();
  await other.join(second);
  await openDevice(second);
  await expect(shelfOf(second).getByText("Thistle")).toHaveCount(0);
  await signIn(second);
  await expect(profile(second).getByText("News from your other device")).toBeVisible();
  await profile(second).getByRole("button", { name: "Show it" }).click();
  await expect(shelfOf(second).getByText("Thistle").first()).toBeVisible();
});

test("whoever is too young, or slips, is told so, and nothing is asked of Google", async ({
  page,
}) => {
  await openDevice(page);
  await openFromMenu(page, "Settings");
  await page.getByRole("button", { name: /^One hedgehog on all your devices/ }).click();
  const year = profile(page).getByLabel("Your year of birth");
  await year.fill("86");
  await year.press("Enter");
  await expect(profile(page).getByRole("alert")).toHaveText(/four digits/);
  await expect(year).toBeFocused();
  await year.fill(String(new Date().getFullYear() - 12));
  await year.press("Enter");
  await expect(profile(page).getByRole("alert")).toHaveText(/16 and older/);
  await expect(profile(page)).toBeVisible();
});

test("the list of books goes along only when the reader says so", async ({ page }) => {
  await openDevice(page, READING);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();
  const choices = profile(page).getByRole("radiogroup", { name: "The list of my books" });
  await expect(choices.getByRole("radio", { name: "Off" })).toBeChecked();
  await choices.getByText("On", { exact: true }).click();
  await expect(profile(page).getByText(SAME)).toBeVisible();
  await page.reload();
  await expect(choices.getByRole("radio", { name: "On" })).toBeChecked();
});

test("the reader saves everything that the server has", async ({ page }) => {
  await openDevice(page, READING);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();
  await profile(page).getByRole("button", { name: "Get my data" }).click();
  const save = profile(page).getByRole("button", { name: "Save the file" });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(await readFile(await download.path(), "utf8")).toContain("Thistle");
  await expect(profile(page).getByText(/^Saved\./)).toBeVisible();
});

test("signs out, and in again", async ({ page }) => {
  await openDevice(page, READING);
  await signIn(page);
  await profile(page)
    .getByRole("button", { name: /^Sign out/ })
    .click();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await page.reload();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("deletes the profile after a question, and keeps everything on the device", async ({
  page,
}) => {
  await openDevice(page, READING);
  await signIn(page);
  await profile(page)
    .getByRole("button", { name: /^Delete my profile/ })
    .click();
  const question = page.locator('[data-screen="alert.delete-profile"]');
  await question.getByRole("button", { name: "Delete" }).click();
  await expect(profile(page).getByRole("status").first()).toHaveText(/^Your profile is deleted\./);
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(shelfOf(page).getByText("Thistle").first()).toBeVisible();
});

test("the shelf says when this device was signed out elsewhere", async ({ page, context }) => {
  await openDevice(page, READING);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();
  const second = await context.newPage();
  await other.join(second);
  await openDevice(second);
  await signIn(second);
  await profile(second)
    .getByRole("button", { name: /^Delete my profile/ })
    .click();
  await second
    .locator('[data-screen="alert.delete-profile"]')
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(profile(second).getByRole("status").first()).toHaveText(/deleted/);
  await page.goto("/prepared-app/?awake=feature.profile#main.shelf");
  await page.reload();
  await expect(shelfOf(page).getByText("This device is signed out")).toBeVisible();
});
