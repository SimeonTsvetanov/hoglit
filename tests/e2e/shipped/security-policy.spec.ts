// The security policy of app/build/security-policy.ts, enforced by a real browser. Every other test of the built app also
// runs under it, and a refusal the app causes itself fails that test (tests/e2e/support/test.ts).
import { type Page, test as bare } from "@playwright/test";
import { DORMANT } from "../../../app/src/dormant.ts";
import { MODULES } from "../../../app/src/modules.ts";
import { listScreens } from "../../../app/src/shell/layers/index.ts";
import { expect, test } from "../support/test.ts";

for (const screen of listScreens(MODULES.filter(({ id }) => !DORMANT.has(id)))) {
  test(`allows all that ${screen} needs`, async ({ page }) => {
    await page.goto(`/#${screen}`);
    await expect(page.locator(`[data-screen="${screen}"] h1`)).toBeVisible();
  });
}

/** An address that is not ours. It would answer every request, so only the policy can keep one from it. */
const ELSEWHERE = "https://elsewhere.example";

/** Lets {@link ELSEWHERE} answer, and returns the requests that have reached it. */
async function openElsewhere(page: Page): Promise<readonly string[]> {
  const reached: string[] = [];
  await page.route(`${ELSEWHERE}/**`, async (route) => {
    reached.push(route.request().url());
    await route.fulfill({ headers: { "access-control-allow-origin": "*" }, body: "" });
  });
  return reached;
}

// `bare`, because here the refusals, which the browser also writes to the console, are what the test asks for.
bare.describe("refuses", () => {
  bare.use({ serviceWorkers: "block" }); // or the worker answers before the changed page does

  for (const [what, tag, directive] of [
    ["an inline script", '<script>document.title = "taken over"</script>', "script-src-elem"],
    [
      "a handler in an attribute",
      '<img src="/gone" onerror="document.title=1">',
      "script-src-attr",
    ],
    [
      "a script from another address",
      `<script src="${ELSEWHERE}/a.js"></script>`,
      "script-src-elem",
    ],
    ["a picture from another address", `<img src="${ELSEWHERE}/a.png">`, "img-src"],
    ["an inline style", "<style>body { display: none }</style>", "style-src-elem"],
    ["a frame", '<iframe src="/"></iframe>', "frame-src"],
    ["another base for all addresses", `<base href="${ELSEWHERE}/">`, "base-uri"],
  ] as const) {
    bare(what, async ({ page }) => {
      const reached = await openElsewhere(page);
      await page.addInitScript(() => {
        const refused: string[] = [];
        Object.assign(window, { refused });
        document.addEventListener("securitypolicyviolation", ({ effectiveDirective }) => {
          refused.push(effectiveDirective);
        });
      });
      // The built page as it ships, with one thing more.
      await page.route("/", async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace("</body>", `${tag}</body>`);
        await route.fulfill({ response, body });
      });
      await page.goto("/");
      await expect(page.locator("h1").last()).toBeVisible();
      expect(
        await page.evaluate(() => (window as unknown as { refused: string[] }).refused),
      ).toEqual([directive]);
      expect(await page.title()).toBe("Hoglit");
      expect(reached).toEqual([]);
    });
  }

  bare("a form that sends to another address", async ({ page }) => {
    const reached = await openElsewhere(page);
    await page.goto("/");
    const refused = page.waitForEvent("console", (message) =>
      message.text().includes("form-action"),
    );
    await page.evaluate((address) => {
      const form = document.createElement("form");
      form.action = address;
      document.body.append(form);
      form.submit();
    }, `${ELSEWHERE}/form`);
    await refused;
    expect(reached).toEqual([]);
  });

  bare("a request to another address", async ({ page }) => {
    const reached = await openElsewhere(page);
    await page.goto("/");
    const answer = page.evaluate((address) => fetch(address).then(() => "sent"), ELSEWHERE);
    await expect(answer).rejects.toThrow("Failed to fetch");
    expect(reached).toEqual([]);
  });
});
