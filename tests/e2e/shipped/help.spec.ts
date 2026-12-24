// Help in the app as it ships: its answers, the licences and the letter are there without a connection.
import { expect, test } from "../support/test.ts";

test("without a connection the answers open, the licences are readable, and the letter shows what it says", async ({
  page,
  context,
}) => {
  await page.goto("/#main.help");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  const help = page.locator('[data-screen="main.help"]');
  const answer = help.getByText("the app and the books on your shelf open without one");
  await expect(answer).toBeHidden();
  await help.getByText("Does the app work without a connection?").click();
  await expect(answer).toBeVisible();
  await expect(help.getByRole("link")).toHaveAttribute("href", "/privacy/");

  await help.getByRole("button", { name: "Licences" }).press("Enter");
  const licences = page.locator('[data-screen="main.licences"]');
  // With a key: a click at once would count as the second one of a double tap.
  await licences.locator("summary", { hasText: /^react-dom .*: MIT$/ }).press("Enter");
  await expect(
    licences.getByText("Permission is hereby granted").filter({ visible: true }),
  ).toHaveCount(1);
  await page.goBack();

  await help.getByRole("button", { name: "Report a problem" }).press("Enter");
  const report = page.locator('[data-screen="main.report"]');
  const link = report.getByRole("link", { name: "Write a letter" });
  const letter = new URL((await link.getAttribute("href")) ?? "");
  expect(letter.protocol + letter.pathname).toBe("mailto:hello@hoglit.com");
  const body = letter.searchParams.get("body")?.replaceAll("\r\n", "\n") ?? "";
  // All that is sent is shown, but for the empty lines.
  await expect(report.locator(".help-letter-line")).toHaveText(body.split(/\n+/));
  expect(body).toMatch(/^What happened:\n\n\nVersion: [\w-]{8}\nBrowser: Mozilla.*\nLanguage: en$/);
});
