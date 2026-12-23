import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { connectToCloudflare, type Fetch } from "./ask-cloudflare.ts";
import { MADE_UP_SETTINGS } from "./test/fake-api.ts";

const { apiToken } = MADE_UP_SETTINGS;

/** Asks for something and returns the answer, or the words of the failure. */
async function ask(fetch: Fetch, uploadToken?: string): Promise<string> {
  const request = { purpose: "count", method: "GET", path: "/number" } as const;
  try {
    return await connectToCloudflare(MADE_UP_SETTINGS, fetch)(
      uploadToken === undefined ? request : { ...request, uploadToken },
      z.string(),
    );
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

const answering =
  (body: unknown, status = 200): Fetch =>
  () =>
    Promise.resolve(Response.json(body, { status }));

describe("connectToCloudflare", () => {
  it("shows the API token, but the upload token where a request brings one", async () => {
    const shown: (string | null)[] = [];
    const fetch: Fetch = (input, init) => {
      shown.push(new Request(input, init).headers.get("Authorization"));
      return Promise.resolve(Response.json({ success: true, result: "one" }));
    };
    expect(await ask(fetch)).toBe("one");
    expect(await ask(fetch, "eyJupload")).toBe("one");
    expect(shown).toEqual([`Bearer ${apiToken}`, "Bearer eyJupload"]);
  });

  it("says which permission is missing when the API token is refused", async () => {
    const refused = answering(
      { success: false, errors: [{ code: 10000, message: "Authentication error" }], result: null },
      403,
    );
    expect(await ask(refused)).toBe(
      "Cloudflare refused to count: HTTP 403, Authentication error (10000). Give CLOUDFLARE_API_TOKEN a token with the " +
        'permission "Workers Scripts: Edit" for this account.',
    );
  });

  it("points to the proxy when the upload token is refused, because it was good a moment ago", async () => {
    expect(await ask(answering({ success: false }, 401), "eyJupload")).toContain(
      "A proxy that writes its own Authorization header does that",
    );
  });

  it("does not take a page for an answer", async () => {
    const page: Fetch = () =>
      Promise.resolve(new Response("<h1>Bad gateway</h1>", { status: 502 }));
    expect(await ask(page)).toContain(
      "HTTP 502, no reason given. The fault is on Cloudflare's side: look at https://www.cloudflarestatus.com/",
    );
  });

  it("takes a no for a no, also with a status that sounds like a yes", async () => {
    const no = { success: false, errors: [{ code: 7, message: "too many" }], result: "one" };
    expect(await ask(answering(no))).toBe(
      "Cloudflare refused to count: HTTP 200, too many (7). Repair what it names, then run the command again.",
    );
  });

  it("hears the reason of a refusal that comes without a result", async () => {
    const refused = answering({ success: false, errors: [{ code: 7, message: "too many" }] }, 429);
    expect(await ask(refused)).toContain("HTTP 429, too many (7). Repair what it names");
  });

  it.each<{ name: string; status: number; answer: Fetch }>([
    {
      name: "a page",
      status: 413,
      answer: () => Promise.resolve(new Response("<h1>Too large</h1>", { status: 413 })),
    },
    { name: "an empty list", status: 200, answer: answering({ success: false, errors: [] }) },
  ])("does not send anybody to a reason that $name does not give", async ({ status, answer }) => {
    expect(await ask(answer)).toBe(
      `Cloudflare refused to count: HTTP ${String(status)}, no reason given. Wait a few minutes, then run the command again. ` +
        "When it is refused again, compare scripts/publish/cloudflare.ts with Cloudflare's API description.",
    );
  });

  it("does not call an answer a no that broke off after the status", async () => {
    const cut: Fetch = () => Promise.resolve(new Response('{ "success": tr'));
    expect(await ask(cut)).toBe(
      "Cloudflare answered HTTP 200 when asked to count, but the answer broke off or is not in the form it always has. So " +
        "nobody knows whether it was done. Run the command again.",
    );
  });

  it("waits a minute at most", async () => {
    const limit = vi.spyOn(AbortSignal, "timeout");
    let signal: unknown;
    await ask((_input, init) => {
      signal = init?.signal;
      return Promise.resolve(Response.json({ success: true, result: "one" }));
    });
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(limit).toHaveBeenCalledWith(60_000);
  });

  it("refuses an answer in another shape", async () => {
    expect(await ask(answering({ success: true, result: 1 }))).toContain(
      "its answer has another shape than expected",
    );
  });

  it("hides the token when an answer in another shape repeats it", async () => {
    // Zod names a key that it does not know.
    const shape = z.strictObject({});
    const repeating = answering({ success: true, result: { [apiToken]: 1 } });
    const request = { purpose: "count", method: "GET", path: "/number" } as const;
    const asking = connectToCloudflare(MADE_UP_SETTINGS, repeating)(request, shape);
    await expect(asking).rejects.toThrow('Unrecognized key: "(the token)"');
  });

  it("hides the token when the connection itself repeats it", async () => {
    const broken: Fetch = () =>
      Promise.reject(new TypeError("failed", { cause: new Error(`Bearer ${apiToken}`) }));
    expect(await ask(broken)).toBe(
      "Cloudflare did not answer when asked to count: failed, Bearer (the token). Try again when the connection is back.",
    );
  });
});
