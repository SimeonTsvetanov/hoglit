// A route that belongs to no module, for the tests of what all routes share. It is not in ROUTES, so it never ships.
import * as z from "zod/mini";
import { defineRoute } from "../../src/route.ts";

/** Waits for the database and answers `{}`. It needs no table, so no migration can break the tests that use it. */
export const probeRoute = defineRoute({
  path: "/v1/probe/:id",
  parameters: z.object({ id: z.string() }),
  answer: async ({ database }) => {
    await database.prepare("SELECT 1").first();
    return { ok: true, json: "{}" };
  },
});
