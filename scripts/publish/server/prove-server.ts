// The proof that the live server is ours, closed, and able to reach its database. It asks as a stranger does: nobody is signed
// in, and nothing is written.
import type { Fetch } from "../ask-cloudflare.ts";
import { describeError } from "../ask-cloudflare.ts";
import type { Difference } from "../live-check.ts";

/** Where the server stands, and who may read its answers. */
export interface LiveServer {
  /** Without a slash at the end. */
  readonly address: string;
  /** The page of the app, as a browser names it. */
  readonly appOrigin: string;
  readonly fetch: Fetch;
}

/** One question to the server, and what is wrong with its answer. */
interface Inquiry {
  readonly path: string;
  readonly init?: RequestInit;
  readonly findProblem: (response: Response, code: string | undefined) => string | undefined;
}

/** What the server says of every answer (edge/src/create-server.ts), and what a reader would miss without it. */
const HEADERS: Readonly<Record<string, RegExp>> = {
  "cache-control": /^no-store$/,
  "content-security-policy": /default-src 'none'/,
  "strict-transport-security": /max-age=31536000/,
};
/** Longer than the server may think about an answer (edge/src/limits.ts). */
const PATIENCE_MS = 15_000;
/** Has the form of a session, and belongs to nobody: the server has to look for it in the database. */
const NOBODYS_SESSION = "A".repeat(43);

/** Asks every question once and returns what is wrong. */
export async function findServerProblems(server: LiveServer): Promise<readonly Difference[]> {
  const answers = await Promise.all(
    inquiriesFor(server.appOrigin).map((inquiry) => ask(server, inquiry)),
  );
  return answers.filter((problem) => problem !== undefined);
}

function inquiriesFor(appOrigin: string): readonly Inquiry[] {
  return [
    { path: "/", findProblem: (response, code) => expectRefusal(response, code, NOWHERE) },
    {
      path: "/v1/profile/read",
      init: {
        method: "POST",
        headers: {
          Authorization: `Bearer ${NOBODYS_SESSION}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: 0 }),
      },
      findProblem: (response, code) => expectRefusal(response, code, STRANGER),
    },
    {
      path: "/v1/sign-in",
      init: questionBefore(appOrigin),
      findProblem: ({ headers }) =>
        headers.get("access-control-allow-origin") === appOrigin
          ? undefined
          : "does not let the pages of the app read its answers",
    },
    {
      path: "/v1/sign-in",
      init: questionBefore("https://example.com"),
      findProblem: ({ headers }) =>
        headers.has("access-control-allow-origin")
          ? "lets the pages of another site read its answers"
          : undefined,
    },
  ];
}

/** The refusals that are expected, with the status and the code of edge/src/server-errors.ts. */
const NOWHERE = { status: 404, code: "ADDRESS_UNKNOWN" } as const;
const STRANGER = { status: 401, code: "SIGN_IN_REQUIRED" } as const;

/** What a browser asks before it sends a request from a page of another address. */
function questionBefore(origin: string): RequestInit {
  return {
    method: "OPTIONS",
    headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
  };
}

function expectRefusal(
  { status, headers }: Response,
  code: string | undefined,
  expected: { readonly status: number; readonly code: string },
): string | undefined {
  if (status !== expected.status || code !== expected.code) {
    return `answered HTTP ${String(status)} (${code ?? "not in the form of our server"}), not ${String(expected.status)} (${expected.code})`;
  }
  const wrong = Object.entries(HEADERS).find(([name, form]) => !form.test(headers.get(name) ?? ""));
  return wrong === undefined ? undefined : `answered without the right header ${wrong[0]}`;
}

async function ask(
  { address, fetch }: LiveServer,
  { path, init, findProblem }: Inquiry,
): Promise<Difference | undefined> {
  const name = `${init?.method ?? "GET"} ${address}${path}`;
  try {
    const signal = AbortSignal.timeout(PATIENCE_MS);
    const response = await fetch(`${address}${path}`, { ...init, signal });
    const problem = findProblem(response, readCode(await response.text()));
    return problem === undefined ? undefined : { address: name, problem };
  } catch (error) {
    return { address: name, problem: `did not answer: ${describeError(error)}` };
  }
}

/** Returns the code of a refusal, when the text is one of our server. */
function readCode(text: string): string | undefined {
  return /"code":"([A-Z_]+)"/.exec(text)?.[1];
}
