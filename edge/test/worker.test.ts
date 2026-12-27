// The Worker as it ships: it recognises nobody who only claims to be somebody.
import { describe, expect, it } from "vitest";
import { ROUTES } from "../src/routes/list.ts";
import worker from "../src/worker.ts";
import { sampleOf } from "./support/route-bench.ts";
import { openTestDatabase } from "./support/sqlite-database.ts";
import { createTestEnvironment, readRefusal, signedInAs } from "./support/test-server.ts";
import { WRANGLER_CONFIG } from "./support/wrangler-config.ts";

describe("the shipped Worker", () => {
  it.each([
    { claim: "nothing", headersOf: () => ({}) },
    { claim: "the sign-in of the tests", headersOf: signedInAs },
    { claim: "a token", headersOf: (account: string) => ({ Authorization: `Bearer ${account}` }) },
    { claim: "a cookie", headersOf: (account: string) => ({ Cookie: `account=${account}` }) },
  ])("refuses at every route a request that carries $claim", async ({ headersOf }) => {
    for (const { reader, own, fill } of ROUTES.map(sampleOf)) {
      const database = openTestDatabase();
      fill(database);
      const answer = await worker.fetch(
        new Request(`https://edge.example${own}?account=${reader}`, { headers: headersOf(reader) }),
        createTestEnvironment({ DATABASE: database }),
      );
      expect(answer.status).toBe(401);
      expect(answer.headers.get("WWW-Authenticate")).toBe("Bearer");
      expect(await readRefusal(answer)).toMatchObject({ code: "SIGN_IN_REQUIRED" });
    }
  });

  it("forgets what is old when Cloudflare starts it, and the configuration names a time for that", async () => {
    const database = openTestDatabase();
    database.run("INSERT INTO deleted_reader VALUES ('ana', 1, 1)");
    await worker.scheduled(undefined, createTestEnvironment({ DATABASE: database }));
    expect(database.run("SELECT * FROM deleted_reader")).toEqual([]);
    expect(WRANGLER_CONFIG.triggers.crons).toHaveLength(1);
  });
});
