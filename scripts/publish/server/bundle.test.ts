// The packed server runs by itself: it is started from its text alone, as Cloudflare does.
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { createTestEnvironment } from "../../../edge/test/support/test-server.ts";
import { openTestDatabase } from "../../../edge/test/support/sqlite-database.ts";
import { bundleServer } from "./bundle.ts";

/** What Cloudflare calls. */
interface PackedServer {
  readonly default: {
    readonly fetch: (request: Request, environment: unknown) => Promise<Response>;
  };
}

it("is one module that loads nothing and answers", async () => {
  const code = await bundleServer(
    fileURLToPath(new URL("../../../edge/src/worker.ts", import.meta.url)),
  );
  expect(code).not.toMatch(/^\s*import\s/m);
  const module = (await import(
    /* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
  )) as PackedServer; // because the text has no types
  const answer = await module.default.fetch(
    new Request("https://edge.example/v1/profile/records/a/b"),
    createTestEnvironment({ DATABASE: openTestDatabase() }),
  );
  expect(answer.status).toBe(401);
});
