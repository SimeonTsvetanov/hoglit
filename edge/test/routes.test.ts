// Runs the route kit on every route of the server, and shows that the kit catches a route that breaks its promise.
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { defineRoute, type RouteAnswer, type ServerRoute } from "../src/route.ts";
import { ROUTES } from "../src/routes/index.ts";
import { openRouteBench, type RouteSample } from "./support/route-bench.ts";
import { ROUTE_KIT } from "./support/route-kit.ts";

describe.each(ROUTES)("$path", (route) => {
  it.each(ROUTE_KIT)("$promise", ({ run }) => run(openRouteBench(route)));
});

// The routes below read a table of this test alone, so that removing a module of the server does not touch it. The table
// and the address have names that no module would take, because the real migrations have already run in this database.
describe("the route kit", () => {
  const path = "/v1/kit-self-test/:id";
  const parameters = z.object({ id: z.string().check(z.maxLength(9)) });

  const sample: RouteSample = {
    reader: "ana",
    fill: ({ run }) => {
      run("CREATE TABLE kit_self_test (account TEXT, id TEXT, json TEXT)");
      run(
        `INSERT INTO kit_self_test VALUES ('ana', 's1', '{"name":"mine"}'), ('boris', 's2', '{}')`,
      );
    },
    own: "/v1/kit-self-test/s1",
    ownRecord: '{"name":"mine"}',
    foreign: "/v1/kit-self-test/s2",
    missing: "/v1/kit-self-test/s3",
    malformed: "/v1/kit-self-test/0123456789",
  };

  const answerWith = (row: unknown): RouteAnswer => {
    const found = z.safeParse(z.object({ json: z.string() }), row);
    return found.success
      ? { ok: true, json: found.data.json }
      : { ok: false, code: "RECORD_NOT_FOUND" };
  };

  const honestRoute = defineRoute({
    path,
    parameters,
    answer: async ({ reader, parameters: { id }, database }) => {
      const query = database.prepare(
        "SELECT json FROM kit_self_test WHERE account = ?1 AND id = ?2",
      );
      return answerWith(await query.bind(reader.account, id).first());
    },
  });

  /** Forgets the account, which is the mistake the kit exists for. */
  const leakingRoute = defineRoute({
    path,
    parameters,
    answer: async ({ parameters: { id }, database }) =>
      answerWith(
        await database.prepare("SELECT json FROM kit_self_test WHERE id = ?1").bind(id).first(),
      ),
  });

  /** Gives nothing away but the fact that the record exists. */
  const hintingRoute: ServerRoute = {
    path,
    answer: async (request) => {
      const [honest, leak] = [
        await honestRoute.answer(request),
        await leakingRoute.answer(request),
      ];
      return !honest.ok && leak.ok ? { ...honest, detail: "not yours" } : honest;
    },
  };

  const emptyRoute: ServerRoute = {
    path,
    answer: () => Promise.resolve({ ok: true, json: "null" }),
  };

  it.each(ROUTE_KIT)("lets an honest route pass: $promise", ({ run }) =>
    run(openRouteBench(honestRoute, sample)),
  );

  it.each([
    {
      mistake: "gives away another reader's record",
      route: leakingRoute,
      promise: "another reader's record",
      says: "Name reader.account in its SQL",
    },
    {
      mistake: "hints that the record exists",
      route: hintingRoute,
      promise: "another reader's record",
      says: "Give both cases the same one",
    },
    {
      mistake: "answers without the record",
      route: emptyRoute,
      promise: "the reader's own record",
      says: "expected 'null' to be",
    },
  ])("fails a route that $mistake", async ({ route, promise, says }) => {
    const check = ROUTE_KIT.find((candidate) => candidate.promise.includes(promise));
    await expect(check?.run(openRouteBench(route, sample))).rejects.toThrow(says);
  });

  it("asks for a sample of a new route", () => {
    expect(() => openRouteBench(honestRoute)).toThrow(
      "The route /v1/kit-self-test/:id has no sample",
    );
  });
});
