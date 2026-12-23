// The kit of the socket ServerRoute: what every route promises (docs/PLAN.md §4). A route passes it or is not merged.
import type { KitCheck } from "@app/core/contracts";
import { expect } from "vitest";
import { MAX_BODY_BYTES } from "../../src/limits.ts";
import { readRefusal } from "./test-server.ts";

/** What the test of a route hands to the kit: a server with the route, two readers with records, and one signed in. */
export interface RouteBench {
  /** An address where the signed-in reader has a record. */
  readonly own: string;
  /** What the route answers there, as text. */
  readonly ownRecord: string;
  /** An address where only another reader has one. */
  readonly foreign: string;
  /** An address where nobody has one. */
  readonly missing: string;
  /** An address with a part of the wrong form. */
  readonly malformed: string;
  /** Sends a request, signed in unless `asStranger` is set. */
  readonly ask: (
    address: string,
    request?: { readonly asStranger?: boolean; readonly method?: string; readonly body?: string },
  ) => Promise<Response>;
  /** From now on the network address of the caller has used up its limit. */
  readonly useUpLimit: () => void;
}

/** Checks that an answer is a refusal, then returns everything it gives away, without the id of the request. */
async function describeRefusal(answer: Response, status: number, advice: string): Promise<unknown> {
  expect(answer.status, advice).toBe(status);
  return { headers: [...answer.headers], refusal: await readRefusal(answer) };
}

async function givesOwnRecord({ ask, own, ownRecord }: RouteBench): Promise<void> {
  const answer = await ask(own);
  expect(answer.status).toBe(200);
  expect(await answer.text()).toBe(ownRecord);
}

async function answersHeadLikeGet({ ask, own, foreign, missing }: RouteBench): Promise<void> {
  for (const address of [own, foreign, missing]) {
    const [head, get] = [await ask(address, { method: "HEAD" }), await ask(address)];
    expect(head.status).toBe(get.status);
    expect([...head.headers]).toEqual([...get.headers]);
    expect(await head.text()).toBe("");
  }
}

async function hidesForeignRecord({ ask, foreign, missing }: RouteBench): Promise<void> {
  const refusedForeign = await describeRefusal(
    await ask(foreign),
    404,
    "The route does not hide the record of another reader. Name reader.account in its SQL",
  );
  const refusedMissing = await describeRefusal(
    await ask(missing),
    404,
    "The route does not say that a record is missing. Answer with RECORD_NOT_FOUND",
  );
  expect(
    refusedForeign,
    "The refusal shows that another reader has the record. Give both cases the same one",
  ).toEqual(refusedMissing);
}

async function tellsStrangersNothing(bench: RouteBench): Promise<void> {
  const { ask, own, foreign, missing, malformed } = bench;
  const refusals: unknown[] = [];
  for (const address of [own, foreign, missing, malformed]) {
    const answer = await ask(address, { asStranger: true });
    const advice = `A stranger must get 401 at ${address}. Ask for the reader before the route answers`;
    refusals.push(await describeRefusal(answer, 401, advice));
  }
  expect(refusals).toEqual(refusals.map(() => refusals[0]));
}

async function refusesMalformedAddress({ ask, malformed }: RouteBench): Promise<void> {
  expect((await ask(malformed)).status).toBe(400);
}

async function refusesLargeBody({ ask, own }: RouteBench): Promise<void> {
  const body = "x".repeat(MAX_BODY_BYTES + 1);
  expect((await ask(own, { method: "POST", body })).status).toBe(413);
}

async function refusesTooManyRequests({ ask, own, useUpLimit }: RouteBench): Promise<void> {
  useUpLimit();
  expect((await ask(own)).status).toBe(429);
}

/** Everything a route promises. */
export const ROUTE_KIT: readonly KitCheck<RouteBench>[] = [
  { promise: "gives a reader the reader's own record", run: givesOwnRecord },
  { promise: "answers HEAD like GET, without the body", run: answersHeadLikeGet },
  {
    promise: "answers another reader's record exactly as one that does not exist",
    run: hidesForeignRecord,
  },
  {
    promise: "answers a stranger who reads the same, whatever record the address names",
    run: tellsStrangersNothing,
  },
  {
    promise: "refuses an address with a part of the wrong form",
    run: refusesMalformedAddress,
  },
  { promise: "refuses a body over the limit", run: refusesLargeBody },
  { promise: "refuses a caller who has used up the limit", run: refusesTooManyRequests },
];
