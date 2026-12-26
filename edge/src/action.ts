// The socket for addresses that change something. `route.ts` is its sister for reading. Both have their guards from
// create-server.ts; an action says only what it takes, how it checks that, and what it does.
import * as z from "zod/mini";
import type { Environment } from "./environment.ts";
import type { RouteAnswer } from "./route.ts";

/** An action as its author describes it. */
interface ActionDescription<Body> {
  /** Begins with the version, because installed apps keep calling the address they know. */
  readonly path: `/v1/${string}`;
  /** Checks what was sent. Each check has a message that says what is expected. */
  readonly body: z.core.$ZodType<Body>;
  readonly answer: (request: {
    readonly body: Body;
    readonly environment: Environment;
  }) => Promise<RouteAnswer>;
}

/**
 * An action the server can mount: a POST with JSON.
 *
 * It is open to anyone, because what it takes is itself the proof: a proof of Google's, or a session. An action on the
 * records of a reader would first need the reader from the server, as a route has it.
 */
export interface OpenAction {
  readonly path: string;
  readonly answer: (request: {
    readonly body: unknown;
    readonly environment: Environment;
  }) => Promise<RouteAnswer>;
}

/** Makes an action out of its description. Its `answer` is only called with a body that passed the check. */
export function defineOpenAction<Body>({
  path,
  body: schema,
  answer,
}: ActionDescription<Body>): OpenAction {
  return {
    path,
    answer: async ({ body, environment }) => {
      const checked = z.safeParse(schema, body);
      if (!checked.success) {
        const detail = checked.error.issues.map(({ message }) => message).join("; ");
        return { ok: false, code: "BODY_INVALID", detail };
      }
      return answer({ body: checked.data, environment });
    },
  };
}
