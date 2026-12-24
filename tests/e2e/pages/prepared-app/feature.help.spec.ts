// The letter of "Report a problem" for somebody without a mail program. The name of this file is the id of the module, so it
// goes with the module. The letter itself: tests/e2e/shipped/help.spec.ts.
import { expect, test } from "../../support/test.ts";

test("the text of the letter can be copied, and the screen says so", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/prepared-app/#main.report");
  const report = page.locator('[data-screen="main.report"]');
  await report.getByRole("button", { name: "Copy the text" }).press("Enter");
  await expect(report.getByRole("status")).toContainText("Copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("What happened:");
  expect(copied).toContain("Version: ");
});
