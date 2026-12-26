// The keys of Google: asked for once, kept as long as Google says, and never invented.
import { describe, expect, it, vi } from "vitest";
import { createGoogleKeys } from "../../src/signing-in/google-keys.ts";

const HOUR = 60 * 60 * 1000;
const KEY = { kid: "k", kty: "RSA", n: "AQAB", e: "AQAB" };

/** Opens a source with a clock the test moves, and counts how often Google is asked. */
function openSource(cacheControl?: string): {
  readonly keys: ReturnType<typeof createGoogleKeys>;
  readonly ask: ReturnType<typeof vi.fn>;
  readonly clock: { now: number };
} {
  const clock = { now: 0 };
  const headers = cacheControl === undefined ? {} : { "Cache-Control": cacheControl };
  const ask = vi.fn(() => Promise.resolve(Response.json({ keys: [KEY] }, { headers })));
  return { keys: createGoogleKeys({ fetch: ask, now: () => clock.now }), ask, clock };
}

describe("the keys of Google", () => {
  it.each([
    { says: "public, max-age=18000, must-revalidate", hours: 5 },
    { says: "max-age=999999999", hours: 24 },
    { says: undefined, hours: 1 },
    { says: "s-maxage=18000", hours: 1 },
  ])("are kept $hours hours when Google says $says", async ({ says, hours }) => {
    const { keys, ask, clock } = openSource(says);
    expect(await keys()).toEqual([KEY]);
    clock.now = hours * HOUR - 1;
    await keys();
    expect(ask).toHaveBeenCalledExactlyOnceWith("https://www.googleapis.com/oauth2/v3/certs");
    clock.now = hours * HOUR;
    await keys();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it.each([
    { answer: "a failure", response: () => new Response("", { status: 503 }) },
    { answer: "something else", response: () => Response.json({ hello: 1 }) },
  ])("are not taken from $answer, and the next request asks again", async ({ response }) => {
    const ask = vi.fn(() => Promise.resolve(response()));
    const keys = createGoogleKeys({ fetch: ask, now: () => 0 });
    await expect(keys()).rejects.toThrow();
    ask.mockImplementation(() => Promise.resolve(Response.json({ keys: [KEY] })));
    expect(await keys()).toEqual([KEY]);
  });
});
