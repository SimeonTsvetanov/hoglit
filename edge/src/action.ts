// The socket for addresses that do something. `route.ts` is its sister for reading one record. Both have their guards from
// create-server.ts; an action says only what it takes, how it checks that, and what it does.
import * as z from "zod/mini";
import type { Environment } from "./environment.ts";
import type { RouteAnswer } from "./route.ts";
import type { Reader } from "./sign-in.ts";

/** What every action gets. */
interface ActionRequest<Body> {
  readonly body: Body;
  readonly environment: Environment;
}

/** What an action for readers gets besides. */
interface ReaderRequest<Body> extends ActionRequest<Body> {
  /** The reader whose records the action may touch. Use this one and never build another from the body. */
  readonly reader: Reader;
}

/** What every action says about itself. */
interface ActionDescription<Body> {
  /** Begins with the version, because installed apps keep calling the address they know. */
  readonly path: `/v1/${string}`;
  /** Checks what was sent. Each check has a message that says what is expected. */
  readonly body: z.core.$ZodType<Body>;
}

/**
 * An action the server can mount: a POST with JSON.
 *
 * `anyone` is for what is itself the proof, such as a session that is ended. Everything about a reader's records is for
 * `readers`: the server asks who it is before it reads what was sent.
 */
export type ServerAction = { readonly path: string } & (
  | {
      readonly isFor: "anyone";
      readonly answer: (request: ActionRequest<unknown>) => Promise<RouteAnswer>;
    }
  | {
      readonly isFor: "readers";
      readonly answer: (request: ReaderRequest<unknown>) => Promise<RouteAnswer>;
    }
);

/** Makes an action for anyone. Its `answer` is only called with a body that passed the check. */
export function defineOpenAction<Body>({
  path,
  body,
  answer,
}: ActionDescription<Body> & {
  readonly answer: (request: ActionRequest<Body>) => Promise<RouteAnswer>;
}): ServerAction {
  return { path, isFor: "anyone", answer: checkedFirst(body, answer) };
}

/** Makes an action for a signed-in reader. Its `answer` is only called with a body that passed the check. */
export function defineReaderAction<Body>({
  path,
  body,
  answer,
}: ActionDescription<Body> & {
  readonly answer: (request: ReaderRequest<Body>) => Promise<RouteAnswer>;
}): ServerAction {
  return { path, isFor: "readers", answer: checkedFirst(body, answer) };
}

function checkedFirst<Body, Request extends ActionRequest<Body>>(
  schema: z.core.$ZodType<Body>,
  answer: (request: Request) => Promise<RouteAnswer>,
): (request: Omit<Request, "body"> & { readonly body: unknown }) => Promise<RouteAnswer> {
  return async (request) => {
    const checked = z.safeParse(schema, request.body);
    if (!checked.success) {
      const detail = checked.error.issues.map(({ message }) => message).join("; ");
      return { ok: false, code: "BODY_INVALID", detail };
    }
    // because only `body` was unknown, and it has just been checked
    return answer({ ...request, body: checked.data } as unknown as Request);
  };
}
