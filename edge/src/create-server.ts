// Builds the server: the guards before every route, in their order, and then the routes. The only file with Hono.
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";
import { expandIPv6 } from "hono/utils/ipaddr";
import type { ServerAction } from "./action.ts";
import { allowedOrigins, type Environment } from "./environment.ts";
import { MAX_ANSWER_MILLISECONDS, MAX_BODY_BYTES, RATE_PERIOD_SECONDS } from "./limits.ts";
import type { RouteAnswer, ServerRoute } from "./route.ts";
import { SERVER_ERRORS, type ErrorBody, type ServerErrorCode } from "./server-errors.ts";
import type { SignInCheck } from "./sign-in.ts";

interface ServerEnv {
  Bindings: Environment;
}

/** What the server is built from. A test gives its own two; worker.ts gives the real ones. */
export interface ServerParts {
  readonly signIn: SignInCheck;
  /** What is read. */
  readonly routes: readonly ServerRoute[];
  /** What changes something. */
  readonly actions: readonly ServerAction[];
}

/** The server as Cloudflare calls it. */
export interface Server {
  readonly fetch: (request: Request, environment: Environment) => Response | Promise<Response>;
}

/**
 * Builds the server.
 *
 * @remarks
 * The guards stand before every address, also one that does not exist, so a new route has them without asking. Their
 * order: a refusal must already carry the security headers and be readable by the app; the time limit starts before all
 * that can wait; and what costs least refuses first.
 *
 * The browser's question before a request (OPTIONS) is answered by `appOriginOnly` and goes no further. It is not
 * counted, because it reaches neither a route nor the database.
 */
export function createServer({ signIn, routes, actions }: ServerParts): Server {
  const server = new Hono<ServerEnv>();
  server.use(
    requestId({ headerName: "" }), // no header: a caller could otherwise choose the id that our log shows
    safeHeaders,
    noStore,
    appOriginOnly,
    timeout(MAX_ANSWER_MILLISECONDS, TOO_SLOW),
    rateLimit,
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c: Context<ServerEnv>) => refuse(c, "BODY_TOO_LARGE"),
    }),
  );
  for (const route of routes) mount(server, route, signIn);
  for (const action of actions) mountAction(server, action, signIn);
  server.notFound((c) => refuse(c, "ADDRESS_UNKNOWN"));
  server.onError((error, c) => {
    console.error(`Request ${c.get("requestId")} failed.`, error);
    return refuse(c, error === TOO_SLOW ? "TOO_SLOW" : "INTERNAL");
  });
  return server;
}

/**
 * What the time limit throws. There is one, so that nothing else that fails can be taken for it.
 *
 * It is made when this file loads, so its stack shows no request: in the log only its message says what happened.
 */
const TOO_SLOW = new HTTPException(SERVER_ERRORS.TOO_SLOW.status, {
  message: SERVER_ERRORS.TOO_SLOW.message,
});

/** An answer is data for our own app: no page may run, frame or guess anything from it. */
const safeHeaders = secureHeaders({
  strictTransportSecurity: "max-age=31536000; includeSubDomains",
  contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  xFrameOptions: "DENY",
});

/** What a reader has must not stay in a cache on the way or on a shared computer. */
const noStore: MiddlewareHandler<ServerEnv> = async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
};

/**
 * Lets a browser hand the answers to the pages of our own app only.
 *
 * The sign-in travels in a header and never in a cookie, so no other site can borrow it and no credentials are allowed.
 */
const appOriginOnly = cors({
  origin: (origin, c: Context<ServerEnv>) =>
    allowedOrigins(c.env.ALLOWED_ORIGINS).includes(origin) ? origin : undefined,
  allowMethods: ["GET", "HEAD", "POST"],
  allowHeaders: ["Authorization", "Content-Type"],
  exposeHeaders: ["Retry-After"],
});

const rateLimit: MiddlewareHandler<ServerEnv> = async (c, next) => {
  // Cloudflare writes this header itself, so a caller cannot invent it. Should it ever be missing, all share one count.
  const networkAddress = c.req.header("CF-Connecting-IP") ?? "unknown";
  const { success } = await c.env.RATE_LIMITER.limit({ key: rateKeyOf(networkAddress) });
  if (success) return next();
  c.header("Retry-After", String(RATE_PERIOD_SECONDS));
  return refuse(c, "RATE_LIMITED");
};

/**
 * Names the caller whose requests are counted together: an IPv4 address, or the first half of an IPv6 address.
 *
 * One home or phone normally owns every IPv6 address with the same first half (64 bits), so it could take a new one for
 * each request and never meet the limit.
 */
function rateKeyOf(networkAddress: string): string {
  if (!networkAddress.includes(":")) return networkAddress;
  return expandIPv6(networkAddress).split(":").slice(0, 4).join(":");
}

/**
 * Puts a route at its address.
 *
 * The reader is asked for before the parts of the address are checked, so a stranger who reads learns nothing about the
 * records, not even which form an address needs. Which methods an address knows is no secret: anyone is told.
 */
function mount(server: Hono<ServerEnv>, route: ServerRoute, signIn: SignInCheck): void {
  server.get(route.path, async (c) => {
    const reader = await signIn.readerOf(c.req.raw, c.env);
    if (reader === undefined) return refuse(c, "SIGN_IN_REQUIRED");
    const parameters = c.req.param();
    const answer = await route.answer({ reader, parameters, database: c.env.DATABASE });
    return send(c, answer);
  });
  server.all(route.path, (c) => refuseMethod(c, "GET, HEAD"));
}

/** Puts an action at its address. Who has to be signed in for it is asked before the server reads what was sent. */
function mountAction(server: Hono<ServerEnv>, action: ServerAction, signIn: SignInCheck): void {
  const { path } = action;
  server.post(path, async (c) => {
    if (action.isFor === "anyone") {
      return withJson(c, (body) => action.answer({ body, environment: c.env }));
    }
    const reader = await signIn.readerOf(c.req.raw, c.env);
    if (reader === undefined) return refuse(c, "SIGN_IN_REQUIRED");
    return withJson(c, (body) => action.answer({ reader, body, environment: c.env }));
  });
  server.all(path, (c) => refuseMethod(c, "POST"));
}

/**
 * Reads the JSON of a request and answers it.
 *
 * Only JSON that is named as such is read. A browser asks us before it sends that from another page, so no other site can
 * make a reader's browser send it.
 */
async function withJson(
  c: Context<ServerEnv>,
  answer: (body: unknown) => Promise<RouteAnswer>,
): Promise<Response> {
  if (!/^application\/json\b/i.test(c.req.header("Content-Type") ?? "")) {
    return refuse(c, "BODY_NOT_JSON");
  }
  // What is not JSON at all is refused like JSON of the wrong form.
  return send(c, await answer(await c.req.json().catch(() => undefined)));
}

function send(c: Context<ServerEnv>, answer: RouteAnswer): Response {
  if (!answer.ok) return refuse(c, answer.code, answer.detail);
  return c.body(answer.json, 200, { "Content-Type": "application/json" });
}

function refuseMethod(c: Context<ServerEnv>, known: string): Response {
  c.header("Allow", known);
  return refuse(c, "METHOD_NOT_ALLOWED");
}

/** Answers with a refusal. Every one goes through here, so all have one form and none carries a cause. */
function refuse(c: Context<ServerEnv>, code: ServerErrorCode, detail?: string): Response {
  const { status, message, ...more } = SERVER_ERRORS[code];
  const body: ErrorBody = {
    error: {
      code,
      message: detail === undefined ? message : `${message} (${detail})`,
      requestId: c.get("requestId"),
    },
  };
  return c.json(body, status, "headers" in more ? more.headers : {});
}
