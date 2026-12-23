// The socket for server routes: what a route has to say about itself, and nothing it could forget. Who is asking, the
// limits and the form of a refusal are the server's part (create-server.ts), the same for every route.
//
// How to add a route: routes/index.ts. The kit that every route passes is edge/test/support/route-kit.ts. It is not
// beside this file, because it needs Vitest and a test sign-in, and neither may be in src/.
import * as z from "zod/mini";
import type { Database } from "./database.ts";
import type { ServerErrorCode } from "./server-errors.ts";
import type { Reader } from "./sign-in.ts";

/** What a route answers: a JSON text as it is, or a refusal. */
export type RouteAnswer =
  | { readonly ok: true; readonly json: string }
  | { readonly ok: false; readonly code: ServerErrorCode; readonly detail?: string };

/** What the server knows about a request when a route gets it. */
interface CheckedRequest {
  /** The reader whose records the route may touch. Use this one and never build another from `parameters`. */
  readonly reader: Reader;
  readonly database: Database;
}

/** The parts of an address that begin with `:`, not checked yet. */
type RawParameters = Readonly<Record<string, string>>;

/** A route as its author describes it. */
interface RouteDescription<Parameters> {
  /** Begins with the version, because installed apps keep calling the address they know. */
  readonly path: `/v1/${string}`;
  /** Checks the parts of the address. Each check has a message that says what is expected. */
  readonly parameters: z.core.$ZodType<Parameters, RawParameters>;
  readonly answer: (
    request: CheckedRequest & { readonly parameters: Parameters },
  ) => Promise<RouteAnswer>;
}

/** A route the server can mount. It reads for a signed-in reader: no approved route does anything else yet. */
export interface ServerRoute {
  readonly path: string;
  readonly answer: (
    request: CheckedRequest & { readonly parameters: RawParameters },
  ) => Promise<RouteAnswer>;
}

/**
 * Makes a route out of its description. Its `answer` is only called with parameters that passed the check.
 *
 * @example
 * export const shelfRoute = defineRoute({
 *   path: "/v1/shelves/:id",
 *   parameters: z.object({ id: z.string().check(z.maxLength(200, "id has at most 200 characters")) }),
 *   answer: async ({ reader, parameters, database }) => { … },
 * });
 */
export function defineRoute<Parameters>({
  path,
  parameters: schema,
  answer,
}: RouteDescription<Parameters>): ServerRoute {
  return {
    path,
    answer: async (request) => {
      const checked = z.safeParse(schema, request.parameters);
      if (!checked.success) {
        const detail = checked.error.issues.map(({ message }) => message).join("; ");
        return { ok: false, code: "PARAMETERS_INVALID", detail };
      }
      return answer({ ...request, parameters: checked.data });
    },
  };
}
