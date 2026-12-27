// What stands on the other side when a reader signs in: a made-up Google, and our real server with a database of its own.
import type { Page, Route } from "@playwright/test";
import { SERVER } from "@app/platform/profile";
import { GOOGLE_APP } from "../../../../app/src/server.ts";
import { openTestGoogle, type TestGoogle } from "../../../../edge/test/support/google.ts";
import { startWholeServer, type WholeServer } from "../../../../edge/test/support/whole-server.ts";
import { type Cell, FIRST_RUN_DONE } from "./kept-reading.ts";

/** The app with its profile awake, up to the `#`. */
export const APP = "/prepared-app/?awake=feature.profile";

/** Where the page of the app leaves the answer of Google (platform.identity). */
const ANSWER_KEY = "sign-in-answer";

/** The other side, which any number of devices can use. */
export interface OtherSide {
  /** Joins this page to it. */
  readonly join: (page: Page) => Promise<void>;
  /** Cuts the line to our server, or mends it. */
  readonly setIsReached: (isReached: boolean) => void;
}

/**
 * Starts it.
 *
 * @param origin - Where the pages of the tests are, because the server answers only pages that it knows.
 * @param settings - What the server is told besides, such as that a new reader needs an invitation.
 */
export async function startOtherSide(
  origin: string,
  settings: Parameters<typeof startWholeServer>[1] = {},
): Promise<OtherSide> {
  const google = await openTestGoogle();
  const whole = startWholeServer(google, {
    GOOGLE_CLIENT_ID: GOOGLE_APP.clientId,
    ALLOWED_ORIGINS: origin,
    ...settings,
  });
  const line = { isReached: true };
  return {
    join: async (page) => {
      await page.route("https://accounts.google.com/**", (route) => choose(route, google, origin));
      await page.route(`${origin}/signed-in`, comeBack);
      await page.route(`${SERVER}/**`, (route) =>
        line.isReached ? answer(route, whole, origin) : route.abort("connectionrefused"),
      );
    },
    setIsReached: (isReached) => {
      line.isReached = isReached;
    },
  };
}

/** The reader has an account and chooses it at once. */
async function choose(route: Route, google: TestGoogle, origin: string): Promise<void> {
  const asked = new URL(route.request().url()).searchParams;
  const proof = await google.prove({ aud: asked.get("client_id"), nonce: asked.get("nonce") });
  const found = new URLSearchParams({ state: asked.get("state") ?? "", id_token: proof });
  await route.fulfill({
    contentType: "text/html",
    body: `<script>location.replace("${origin}/signed-in#${found.toString()}")</script>`,
  });
}

/** What the page `/signed-in` of the app does, but back to the app of this test. */
async function comeBack(route: Route): Promise<void> {
  await route.fulfill({
    contentType: "text/html",
    body: `<script>
      sessionStorage.setItem("${ANSWER_KEY}", location.hash.slice(1));
      location.replace("${APP}#main.profile");
    </script>`,
  });
}

async function answer(route: Route, { server }: WholeServer, origin: string): Promise<void> {
  const request = route.request();
  const given = await request.allHeaders();
  const answered = await server.ask(request.url().slice(SERVER.length), {
    method: request.method(),
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(given["authorization"] !== undefined && { Authorization: given["authorization"] }),
    },
    body: request.postData(),
  });
  await route.fulfill({
    status: answered.status,
    headers: Object.fromEntries(answered.headers),
    body: await answered.text(),
  });
}

/** Opens the app of a reader for whom these records are kept, on a device of its own. */
export async function openDevice(page: Page, cells: readonly Cell[] = []): Promise<void> {
  await page.goto(`${APP}#main.shelf`);
  await page.evaluate(
    (all) => {
      for (const [key, record] of all) sessionStorage.setItem(key, JSON.stringify(record));
    },
    [FIRST_RUN_DONE, ...cells],
  );
  await page.reload();
}
