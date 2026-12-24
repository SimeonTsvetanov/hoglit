// Opens the test page of engine.pages under the security policy of the app, or without it, and watches who asks for what.
import type { Page } from "@playwright/test";
import { ESCAPE_HOST } from "@app/core/contracts/kit";
import { HOSTILE_HOST } from "@app/samples";
import { RUN } from "../../support/run-settings.ts";

/** Longer than the hostile book waits before its page wants to lead away (`refresh` after one second). */
const TIME_TO_ESCAPE_MS = 1_300;

/**
 * Opens the test page.
 *
 * @param hasPolicy - Whether the policy stands in the page: the very words that the built app has in its own.
 * @returns A function that waits a moment and returns the outside addresses that were asked for.
 */
export async function openPage(
  page: Page,
  { hasPolicy }: { readonly hasPolicy: boolean },
): Promise<() => Promise<readonly string[]>> {
  const asked: string[] = [];
  // It answers everything, or a request could fail for another reason than that nobody made it.
  await page.context().route(
    ({ hostname }) => hostname === HOSTILE_HOST || hostname === ESCAPE_HOST,
    async (route) => {
      asked.push(route.request().url());
      await route.fulfill({ headers: { "access-control-allow-origin": "*" }, body: "" });
    },
  );
  const listRequests = async (): Promise<readonly string[]> => {
    await page.waitForTimeout(TIME_TO_ESCAPE_MS);
    return asked;
  };
  await page.exposeFunction("listOutsideRequests", listRequests);
  if (hasPolicy) {
    const policy = await readPolicyTag(page);
    await page.route("**/book-pages/", async (route) => {
      const response = await route.fetch();
      const body = (await response.text())
        .replace("<head>", `<head>${policy}`)
        // The other test pages have an icon without a file, which the policy refuses.
        .replace('<link rel="icon" href="data:," />', "");
      await route.fulfill({ response, body });
    });
  }
  await page.goto("/book-pages/");
  await page.waitForFunction(() => "bookPages" in window);
  return listRequests;
}

/** Reads the policy out of the app as it ships, which every run serves too. */
async function readPolicyTag(page: Page): Promise<string> {
  const response = await page.request.get(RUN.shippedApp.address);
  const [tag] =
    /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(await response.text()) ?? [];
  if (tag === undefined) {
    throw new Error("The built app has no policy: see app/build/security-policy.ts.");
  }
  return tag;
}
