// The guards before every route: headers, origins, limits, and failures that give nothing away. A route of no module
// stands behind them, so these tests stay as they are when a route comes or goes.
import { HTTPException } from "hono/http-exception";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database, Query } from "../src/database.ts";
import type { Environment } from "../src/environment.ts";
import { RATE_PERIOD_SECONDS } from "../src/limits.ts";
import type { ErrorBody } from "../src/server-errors.ts";
import { probeRoute } from "./support/probe-route.ts";
import {
  createCountingLimiter,
  readRefusal,
  signedInAs,
  startTestServer,
  type TestServer,
} from "./support/test-server.ts";
import { WRANGLER_CONFIG } from "./support/wrangler-config.ts";

const APP = "https://app.hoglit.com";
const ADDRESS = "/v1/probe/1";
const headers = signedInAs("ana");

// The limits of src/limits.ts, written out again: raising one is a decision (docs/DECISIONS.md, T-21), so it has to turn
// a test red.
const BODY_LIMIT_BYTES = 65_536;
const TIME_LIMIT_MILLISECONDS = 10_000;

function startProbe(environment: Partial<Environment> = {}): Pick<TestServer, "ask"> {
  return startTestServer({ routes: [probeRoute], environment });
}

/** A database that fails with this error. */
function brokenDatabase(error: Error): Database {
  const fail = (): never => {
    throw error;
  };
  return { prepare: fail, batch: fail };
}

describe("security headers", () => {
  it.each([
    { answer: "a refusal", address: "/nowhere", status: 404 },
    { answer: "an answer", address: ADDRESS, status: 200 },
  ])("are on $answer", async ({ address, status }) => {
    const { ask } = startProbe();
    const answer = await ask(address, { headers });
    expect(answer.status).toBe(status);
    expect(Object.fromEntries(answer.headers)).toMatchObject({
      "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
  });
});

describe("origins", () => {
  it("lets the pages of the app read an answer, also a refusal", async () => {
    const { ask } = startProbe();
    const answer = await ask(ADDRESS, { headers: { Origin: APP } });
    expect(answer.status).toBe(401);
    expect(answer.headers.get("Access-Control-Allow-Origin")).toBe(APP);
    expect(answer.headers.get("Vary")).toContain("Origin");
  });

  it.each([
    "https://hoglit.com",
    "https://app.hoglit.com.example.com",
    "http://app.hoglit.com",
    "http://localhost:5173",
    "null",
  ])("lets no page of %s read an answer", async (origin) => {
    const { ask } = startProbe();
    for (const method of ["GET", "OPTIONS"]) {
      const answer = await ask(ADDRESS, { method, headers: { ...headers, Origin: origin } });
      expect(answer.headers.has("Access-Control-Allow-Origin")).toBe(false);
      expect(answer.headers.has("Access-Control-Allow-Credentials")).toBe(false);
    }
  });

  it("answers the browser's question before a request: the methods and the headers we use only", async () => {
    const { ask } = startProbe();
    const answer = await ask(ADDRESS, {
      method: "OPTIONS",
      headers: { Origin: APP, "Access-Control-Request-Headers": "authorization,x-other" },
    });
    expect(answer.status).toBe(204);
    expect(answer.headers.get("Access-Control-Allow-Origin")).toBe(APP);
    expect(answer.headers.get("Access-Control-Allow-Methods")).toBe("GET,HEAD,POST");
    expect(answer.headers.get("Access-Control-Allow-Headers")).toBe("Authorization,Content-Type");
  });
});

describe("the limit on requests", () => {
  const { limit } = WRANGLER_CONFIG.ratelimits[0].simple;
  const from = (address: string): RequestInit => ({ headers: { "CF-Connecting-IP": address } });

  it(`refuses request ${String(limit + 1)} of one network address and still answers another`, async () => {
    const { ask } = startProbe();
    for (let count = 1; count <= limit; count += 1) {
      expect((await ask("/nowhere", from("192.0.2.1"))).status).toBe(404);
    }
    const refused = await ask("/nowhere", from("192.0.2.1"));
    expect(refused.status).toBe(429);
    expect(refused.headers.get("Retry-After")).toBe(String(RATE_PERIOD_SECONDS));
    expect(await readRefusal(refused)).toMatchObject({ code: "RATE_LIMITED" });
    expect((await ask("/nowhere", from("192.0.2.2"))).status).toBe(404);
  });

  it("counts requests without a network address together, so that hiding it helps nobody", async () => {
    const { ask } = startProbe({ RATE_LIMITER: createCountingLimiter(1) });
    expect((await ask("/nowhere")).status).toBe(404);
    expect((await ask("/nowhere")).status).toBe(429);
  });

  it("refuses in a form that the app can read, whatever address the caller claims to have", async () => {
    const { ask } = startProbe({ RATE_LIMITER: createCountingLimiter(1) });
    const send = (claimed: string): Promise<Response> => {
      const network = { "CF-Connecting-IP": "192.0.2.1", "X-Forwarded-For": claimed };
      return ask("/nowhere", { headers: { Origin: APP, ...network } });
    };
    await send("198.51.100.1");
    const refused = await send("198.51.100.2");
    expect(refused.status).toBe(429);
    expect(Object.fromEntries(refused.headers)).toMatchObject({
      "access-control-allow-origin": APP,
      "access-control-expose-headers": "Retry-After",
      "x-frame-options": "DENY",
    });
  });

  it.each([
    { first: "2001:db8:1:1::1", second: "2001:db8:1:1:ffff::2", status: 429, half: "the same" },
    { first: "2001:db8:1:1::1", second: "2001:db8:1:2::1", status: 404, half: "another" },
    { first: "2001:db8::1", second: "2001:db8::2", status: 429, half: "the same shortened" },
  ])("answers $status to $second after $first, which has $half first half", async (row) => {
    const { ask } = startProbe({ RATE_LIMITER: createCountingLimiter(1) });
    await ask("/nowhere", from(row.first));
    expect((await ask("/nowhere", from(row.second))).status).toBe(row.status);
  });

  it("does not count the browser's question before a request", async () => {
    const { ask } = startProbe({ RATE_LIMITER: createCountingLimiter(1) });
    for (let count = 1; count <= 3; count += 1) {
      expect((await ask(ADDRESS, { method: "OPTIONS" })).status).toBe(204);
    }
    expect((await ask("/nowhere")).status).toBe(404);
  });
});

describe("the limit on the body", () => {
  const largest = "x".repeat(BODY_LIMIT_BYTES);
  const inChunks = (text: string): ReadableStream => new Blob([text]).stream();

  it.each([
    { what: "one byte too many", body: `${largest}x`, status: 413 },
    { what: "one byte too many, announced", body: `${largest}x`, announce: true, status: 413 },
    { what: "one byte too many, in chunks", body: inChunks(`${largest}x`), status: 413 },
    { what: "the largest body", body: largest, status: 404 },
  ])("answers $status to $what", async ({ body, announce, status }) => {
    const { ask } = startProbe();
    const answer = await ask("/nowhere", {
      method: "POST",
      body,
      ...(announce ? { headers: { "Content-Length": String(BODY_LIMIT_BYTES + 1) } } : {}),
      ...(typeof body === "string" ? {} : { duplex: "half" }),
    });
    expect(answer.status).toBe(status);
    const code = status === 413 ? "BODY_TOO_LARGE" : "ADDRESS_UNKNOWN";
    expect(await readRefusal(answer)).toMatchObject({ code });
  });

  it("comes after the limit on requests, which costs less to check", async () => {
    const { ask } = startProbe({ RATE_LIMITER: createCountingLimiter(0) });
    const answer = await ask("/nowhere", { method: "POST", body: `${largest}x` });
    expect(await readRefusal(answer)).toMatchObject({ code: "RATE_LIMITED" });
  });
});

describe("other refusals", () => {
  it("answers any method but reading with the methods it knows", async () => {
    const { ask } = startProbe();
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const answer = await ask(ADDRESS, { method, headers });
      expect(answer.status).toBe(405);
      expect(answer.headers.get("Allow")).toBe("GET, HEAD");
      expect(await readRefusal(answer)).toMatchObject({ code: "METHOD_NOT_ALLOWED" });
    }
  });

  it("gives every refusal an id of its own and ignores one the caller sends", async () => {
    const { ask } = startProbe();
    const send = async (): Promise<unknown> =>
      (await ask("/nowhere", { headers: { "X-Request-Id": "chosen" } })).json();
    const error = {
      code: "ADDRESS_UNKNOWN",
      message: expect.any(String) as unknown,
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
    };
    const [first, second] = [await send(), await send()];
    expect(first).toEqual({ error });
    expect(second).not.toEqual(first);
  });
});

describe("a failure of the server itself", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("tells the caller nothing of the cause and the log everything, under the same id", async () => {
    const cause = new Error("D1_ERROR: no such table: some_table"); // as D1 fails, with SQL in its message
    const { ask } = startProbe({ DATABASE: brokenDatabase(cause) });
    const answer = await ask(ADDRESS, { headers: { ...headers, Origin: APP } });
    expect(answer.status).toBe(500);
    expect(answer.headers.get("Access-Control-Allow-Origin")).toBe(APP);
    const text = await answer.text();
    expect(text).not.toMatch(/D1_ERROR|some_table|\bat /);
    const { error } = JSON.parse(text) as ErrorBody; // because the next lines compare what is in it
    expect(error.code).toBe("INTERNAL");
    expect(console.error).toHaveBeenCalledWith(`Request ${error.requestId} failed.`, cause);
  });

  it("takes no other failure for an answer that took too long, whatever status it carries", async () => {
    const { ask } = startProbe({ DATABASE: brokenDatabase(new HTTPException(504)) });
    const answer = await ask(ADDRESS, { headers });
    expect(answer.status).toBe(500);
    expect(await readRefusal(answer)).toMatchObject({ code: "INTERNAL" });
  });

  it("answers no request while its list of origins is wrong", async () => {
    const { ask } = startProbe({ ALLOWED_ORIGINS: "*" });
    expect((await ask(ADDRESS, { headers })).status).toBe(500);
  });

  const never = new Promise<never>(() => undefined);
  const silent: Query = { bind: () => silent, first: () => never, run: () => never };
  const endlessBody = (): ReadableStream =>
    new ReadableStream({
      start: (stream) => {
        stream.enqueue(new Uint8Array(1));
      },
    });

  it.each([
    {
      waitsFor: "the database",
      environment: { DATABASE: { prepare: () => silent, batch: () => never } },
    },
    { waitsFor: "the count of requests", environment: { RATE_LIMITER: { limit: () => never } } },
    { waitsFor: "the rest of a body", request: { method: "POST", duplex: "half" as const } },
  ])("gives up when it waits too long for $waitsFor", async ({ environment, request }) => {
    vi.useFakeTimers();
    const body = request === undefined ? {} : { ...request, body: endlessBody() };
    const waiting = startProbe(environment).ask(ADDRESS, { headers, ...body });
    await vi.advanceTimersByTimeAsync(TIME_LIMIT_MILLISECONDS);
    const answer = await waiting;
    expect(answer.status).toBe(504);
    expect(await readRefusal(answer)).toMatchObject({ code: "TOO_SLOW" });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/^Request .+ failed\.$/),
      expect.objectContaining({ message: "The answer took too long. Send the request again." }),
    );
  });
});
