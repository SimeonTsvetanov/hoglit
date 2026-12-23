// The Worker as it ships: until sign-in is built it recognises nobody, whatever a request claims.
import { describe, expect, it } from "vitest";
import { ROUTES } from "../src/routes/index.ts";
import worker from "../src/worker.ts";
import { sampleOf } from "./support/route-bench.ts";
import { openTestDatabase } from "./support/sqlite-database.ts";
import { createTestEnvironment, readRefusal, signedInAs } from "./support/test-server.ts";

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
});
