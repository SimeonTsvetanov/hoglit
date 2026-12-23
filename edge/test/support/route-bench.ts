// Prepares the bench on which the route kit tries one route: two readers, each with one record.
import { ROUTES } from "../../src/routes/index.ts";
import type { ServerRoute } from "../../src/route.ts";
import { insertProfileRow } from "../profile/rows.ts";
import type { RouteBench } from "./route-kit.ts";
import type { TestDatabase } from "./sqlite-database.ts";
import { signedInAs, startTestServer } from "./test-server.ts";

/** What the kit needs to know about a route: who asks, the records of two readers, and addresses that lead to them. */
export type RouteSample = Omit<RouteBench, "ask" | "useUpLimit"> & {
  /** The account of the reader who asks. */
  readonly reader: string;
  /** Stores a record of this reader and one of another reader, in whatever table the route reads. */
  readonly fill: (database: TestDatabase) => void;
};

const RECORDS = "/v1/profile/records";
const MY_NOTE = '{"id":"n1","version":1,"text":"mine"}';
const HIS_NOTE = '{"id":"n2","version":1,"text":"his"}';

/** One sample for every route, by its path. */
const ROUTE_SAMPLES: Readonly<Record<string, RouteSample>> = {
  "/v1/profile/records/:kind/:id": {
    reader: "ana",
    fill: (database) => {
      insertProfileRow(database, { account: "ana", kind: "note", id: "n1", record: MY_NOTE });
      insertProfileRow(database, { account: "boris", kind: "note", id: "n2", record: HIS_NOTE });
    },
    own: `${RECORDS}/note/n1`,
    ownRecord: MY_NOTE,
    foreign: `${RECORDS}/note/n2`,
    missing: `${RECORDS}/note/n3`,
    malformed: `${RECORDS}/Not-a-kind/n1`,
  },
};

/**
 * Returns the sample of a route.
 *
 * @throws {@link Error} when the route has none, so that no route stays untried.
 */
export function sampleOf({ path }: ServerRoute): RouteSample {
  const sample = ROUTE_SAMPLES[path];
  if (sample !== undefined) return sample;
  throw new Error(
    `The route ${path} has no sample, so the kit cannot try it: ` +
      `add one to ROUTE_SAMPLES in edge/test/support/route-bench.ts.`,
  );
}

/** Opens a bench for a route. */
export function openRouteBench(route: ServerRoute, sample = sampleOf(route)): RouteBench {
  const { reader, fill, ...addresses } = sample;
  let isUsedUp = false;
  const { ask, database } = startTestServer({
    // A route that ships is tried among all the others, because one of them could answer in its place.
    routes: ROUTES.includes(route) ? ROUTES : [route],
    environment: { RATE_LIMITER: { limit: () => Promise.resolve({ success: !isUsedUp }) } },
  });
  fill(database);
  return {
    ...addresses,
    ask: (address, { asStranger = false, ...init } = {}) =>
      ask(address, { ...init, headers: asStranger ? {} : signedInAs(reader) }),
    useUpLimit: () => {
      isUsedUp = true;
    },
  };
}
