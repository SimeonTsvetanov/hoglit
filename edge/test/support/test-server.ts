// A server for tests: the real one, with a test sign-in, a real SQLite and a limiter that counts in memory.
import type { ServerAction } from "../../src/action.ts";
import { createServer } from "../../src/create-server.ts";
import type { Environment, RateLimiter } from "../../src/environment.ts";
import type { ServerRoute } from "../../src/route.ts";
import { ACTIONS, ROUTES } from "../../src/routes/list.ts";
import type { ErrorBody } from "../../src/server-errors.ts";
import type { SignInCheck } from "../../src/sign-in.ts";
import { openTestDatabase, type TestDatabase } from "./sqlite-database.ts";
import { WRANGLER_CONFIG } from "./wrangler-config.ts";

/** Believes the header `Authorization: Test <account>`. It lives here and not in src/, so that it can never ship. */
const TEST_SIGN_IN: SignInCheck = {
  readerOf: (request) => {
    const [scheme, account] = (request.headers.get("Authorization") ?? "").split(" ");
    return Promise.resolve(scheme === "Test" && account ? { account } : undefined);
  },
};

/** The header with which a test signs a reader in. */
export function signedInAs(account: string): Readonly<Record<string, string>> {
  return { Authorization: `Test ${account}` };
}

/** Counts as Cloudflare does, but in one place and without a period: what was counted stays counted. */
export function createCountingLimiter(limit: number): RateLimiter {
  const counts = new Map<string, number>();
  return {
    limit: ({ key }) => {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return Promise.resolve({ success: count <= limit });
    },
  };
}

/** What Cloudflare would hand the server: the variables that ship, and a limiter with the limit that ships. */
export function createTestEnvironment(
  changes: Pick<Environment, "DATABASE"> & Partial<Environment>,
): Environment {
  return {
    RATE_LIMITER: createCountingLimiter(WRANGLER_CONFIG.ratelimits[0].simple.limit),
    ALLOWED_ORIGINS: WRANGLER_CONFIG.vars.ALLOWED_ORIGINS,
    ...changes,
  };
}

/** What a test may choose. The rest is as it ships. */
interface TestServerOptions {
  readonly routes?: readonly ServerRoute[];
  readonly actions?: readonly ServerAction[];
  /** How a reader is recognised. Without it the header of the tests is believed. */
  readonly signIn?: SignInCheck;
  readonly environment?: Partial<Environment>;
}

/** A server and the means to ask it. */
export interface TestServer {
  readonly database: TestDatabase;
  /** Sends a request to an address such as `/v1/…`. */
  readonly ask: (address: string, init?: RequestInit) => Promise<Response>;
}

/** Starts a server. */
export function startTestServer({
  routes = ROUTES,
  actions = ACTIONS,
  signIn = TEST_SIGN_IN,
  environment,
}: TestServerOptions = {}): TestServer {
  const server = createServer({ signIn, routes, actions });
  const database = openTestDatabase();
  const bindings = createTestEnvironment({ DATABASE: database, ...environment });
  return {
    database,
    ask: async (address, init) =>
      server.fetch(new Request(`https://edge.example${address}`, init), bindings),
  };
}

/** Reads the refusal in an answer, without the id that differs from request to request. */
export async function readRefusal(
  answer: Response,
): Promise<Omit<ErrorBody["error"], "requestId">> {
  // because every refusal has this form, and the test compares what is in it
  const { error } = (await answer.json()) as ErrorBody;
  return { code: error.code, message: error.message };
}
