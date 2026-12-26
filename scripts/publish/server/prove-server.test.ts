// What the proof of the live server finds. That it finds nothing on the real server is tried in publish-server.test.ts.
import { expect, it } from "vitest";
import type { Fetch } from "../ask-cloudflare.ts";
import { findServerProblems } from "./prove-server.ts";
import { createServerAccount, LIVE } from "./test/fake-server-account.ts";

/** Asks the real server, with its answers changed on the way. */
async function problemsWith(change: (answer: Response) => Response): Promise<readonly string[]> {
  const { fetch } = await createServerAccount();
  const changed: Fetch = async (input, init) => change(await fetch(input, init));
  const found = await findServerProblems({
    address: LIVE,
    appOrigin: "https://app.hoglit.com",
    fetch: changed,
  });
  return found.map(({ address, problem }) => `${address} ${problem}`);
}

/** Returns the same answer with one header changed. */
function withHeader(answer: Response, name: string, value: string): Response {
  const headers = new Headers(answer.headers);
  headers.set(name, value);
  return new Response(answer.body, { status: answer.status, headers });
}

it("finds an answer that a cache may keep", async () => {
  const problems = await problemsWith((answer) => withHeader(answer, "Cache-Control", "public"));
  expect(problems[0]).toContain("without the right header cache-control");
});

it("finds a server that lets the pages of every site read its answers", async () => {
  const problems = await problemsWith((answer) =>
    withHeader(answer, "Access-Control-Allow-Origin", "*"),
  );
  expect(problems).toEqual([
    expect.stringContaining("does not let the pages of the app"),
    expect.stringContaining("lets the pages of another site"),
  ]);
});

it("finds another server at the address, and one that does not answer", async () => {
  expect((await problemsWith(() => new Response("Hello")))[0]).toContain(
    "answered HTTP 200 (not in the form of our server), not 404",
  );
  const silent = await problemsWith(() => {
    throw new TypeError("fetch failed");
  });
  expect(silent[0]).toContain("did not answer: fetch failed");
});
