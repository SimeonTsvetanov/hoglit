// The profile as a reader meets it, against the real server: in, the same on a second device, and out again.
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { namedAs, readFor, shelfOf } from "./kept-reading.ts";
import { APP, openDevice, type OtherSide, startOtherSide } from "./signed-in.ts";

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
  await profile(page).getByRole("button", { name: "Yes" }).click();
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

test("whoever is signed in finds no empty note on the shelf while there is no news", async ({
  page,
}) => {
  await openDevice(page);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();
  await page.goto(APP);
  // The place of a note is there as soon as its module is, and three modules have one: the app, the rewards and the profile.
  await expect(shelfOf(page).locator('.library-news [data-part] > [role="status"]')).toHaveCount(3);
  await expect(shelfOf(page).locator(".news-note")).toHaveCount(0);
});

test("the menu leads to signing in, right above Settings", async ({ page }) => {
  await openDevice(page);
  await shelfOf(page).getByRole("button", { name: "Menu" }).press("Enter");
  const rows = page.locator('[data-screen="sheet.menu"] .library-menu-row');
  await expect(rows.first()).toBeVisible();
  const texts = await rows.allInnerTexts();
  expect(texts[texts.indexOf("Settings") - 1]).toBe("Profile and sign-in");
  await rows.filter({ hasText: "Profile and sign-in" }).press("Enter");
  await expect(profile(page).getByText("Are you 16 or older?")).toBeVisible();
});

test("whoever has not answered, or is too young, is told so, and nothing is asked of Google", async ({
  page,
}) => {
  await openDevice(page);
  await openFromMenu(page, "Profile and sign-in");
  const google = profile(page).getByRole("button", { name: "Sign in with Google" });
  await google.click();
  await expect(profile(page).getByText("Answer the question first.")).toBeVisible();
  await profile(page).getByRole("button", { name: "No", exact: true }).click();
  await expect(profile(page).getByText(/work without a profile/)).toBeVisible();
  await expect(google).toHaveCount(0);
  await profile(page).getByRole("button", { name: "Yes" }).click();
  await expect(google).toBeVisible();
});

test("books stay on the device: the profile asks for no list of them", async ({ page }) => {
  await openDevice(page, READING);
  await signIn(page);
  await expect(profile(page).getByText(SAME)).toBeVisible();
  await expect(profile(page).getByRole("group", { name: "The list of my books" })).toHaveCount(0);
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
    .getByRole("button", { name: /^Sign out Everything/ })
    .click();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await page.reload();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

// The server refuses a wrong code, which the browser writes down as an error. `page` may write none.
test("somebody new writes the code of the invitation, and is not sent to Google twice", async ({
  context,
  baseURL,
}) => {
  const page = await context.newPage();
  const invited = await startOtherSide(new URL(baseURL ?? "").origin, {
    MOST_READERS: "20",
    INVITE_CODE: "BODLI-7KQM-92XT",
  });
  await invited.join(page);
  await openDevice(page, READING);
  await signIn(page);
  const field = profile(page).getByRole("textbox", { name: "Code of your invitation" });
  await expect(field).toBeVisible();
  const go = profile(page).getByRole("button", { name: "Sign in with the invitation" });
  await go.click();
  await expect(profile(page).getByRole("alert")).toHaveText("Write the code of your invitation.");
  await field.fill("bodli 7kqm 92xx");
  await field.press("Enter");
  await expect(profile(page).getByRole("alert")).toHaveText(/^This code is not right\./);
  await expect(field).toHaveValue("bodli 7kqm 92xx");
  await field.fill("bodli 7kqm 92xt");
  await go.click();
  await expect(profile(page).getByText(SAME)).toBeVisible();
});

test("whoever has no invitation goes back to where they were", async ({ context, baseURL }) => {
  const page = await context.newPage();
  const invited = await startOtherSide(new URL(baseURL ?? "").origin, { MOST_READERS: "20" });
  await invited.join(page);
  await openDevice(page);
  await signIn(page);
  await profile(page).getByRole("button", { name: "I have none" }).click();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("signs out on all devices at once", async ({ page, context }) => {
  const lost = await context.newPage();
  await other.join(lost);
  await openDevice(lost);
  await signIn(lost);
  await expect(profile(lost).getByText(SAME)).toBeVisible();
  await openDevice(page);
  await signIn(page);
  await profile(page)
    .getByRole("button", { name: /^Sign out on all devices/ })
    .click();
  await expect(profile(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await profile(lost).getByRole("button", { name: "Check now" }).click();
  await expect(profile(lost).getByText("This device is signed out.")).toBeVisible();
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
  await profile(page).getByRole("button", { name: "Close" }).click();
  await expect(shelfOf(page).getByText("Thistle").first()).toBeVisible();
});

// The one that is signed out is refused by the server, which the browser writes down as an error. `page` may write none.
test("the shelf says when this device was signed out elsewhere", async ({ page, context }) => {
  const signedOut = await context.newPage();
  await other.join(signedOut);
  await openDevice(signedOut, READING);
  await signIn(signedOut);
  await expect(profile(signedOut).getByText(SAME)).toBeVisible();

  await openDevice(page);
  await signIn(page);
  await profile(page)
    .getByRole("button", { name: /^Delete my profile/ })
    .click();
  const question = page.locator('[data-screen="alert.delete-profile"]');
  await question.getByRole("button", { name: "Delete" }).click();
  await expect(profile(page).getByRole("status").first()).toHaveText(/deleted/);

  await openDevice(signedOut);
  const note = shelfOf(signedOut).getByRole("button", { name: /^This device is signed out/ });
  await note.click();
  await expect(
    profile(signedOut).getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
});

test("without a connection it says so, and goes on when it is asked again", async ({ context }) => {
  const device = await context.newPage(); // as above: a line that is cut is an error of the page
  await other.join(device);
  await openDevice(device, READING);
  await signIn(device);
  await expect(profile(device).getByText(SAME)).toBeVisible();
  other.setIsReached(false);
  await profile(device).getByRole("button", { name: "Check now" }).click();
  await expect(profile(device).getByText("The server cannot be reached.")).toBeVisible({
    timeout: 10_000, // it tries three times
  });
  other.setIsReached(true);
  await profile(device).getByRole("button", { name: "Check now" }).click();
  await expect(profile(device).getByText("The server cannot be reached.")).toBeHidden();
  await expect(profile(device).getByText(SAME)).toBeVisible();
});

const firstRun = (page: Page) => page.locator('[data-screen="main.first-run"]');

test("a new reader signs in on the first screen, and goes on from there", async ({ page }) => {
  await page.goto(APP);
  await firstRun(page).getByRole("button", { name: "Sign in with Google" }).click();
  // A browser comes back from Google to the screen of the profile, which gives way to the first run.
  await expect(firstRun(page).getByText("You are signed in.")).toBeVisible();
  await firstRun(page).getByRole("button", { name: "Next" }).click();
  await expect(firstRun(page).getByText("Step 2 of")).toBeVisible();
});

test("a new reader can go on without a profile", async ({ page }) => {
  await page.goto(APP);
  await expect(firstRun(page).getByRole("link", { name: "Terms" })).toBeVisible();
  await expect(firstRun(page).getByRole("link", { name: "Privacy" })).toBeVisible();
  await firstRun(page).getByRole("button", { name: "Go on without a profile" }).click();
  await expect(firstRun(page).getByText("Step 2 of")).toBeVisible();
});
