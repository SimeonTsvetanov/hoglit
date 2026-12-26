// A Cloudflare for tests of publishing the server. Its API remembers what it was asked; behind the live address answers the real
// server, with a real SQLite.
import { startWholeServer } from "../../../../edge/test/support/whole-server.ts";
import { openTestGoogle } from "../../../../edge/test/support/google.ts";
import type { Fetch } from "../../ask-cloudflare.ts";
import type { Clock } from "../../look-again.ts";

/** One binding, as it is uploaded and as it is told back. */
type Binding = Readonly<Record<string, unknown>>;

/** What the made-up account holds, and what a test may change. */
export interface ServerAccount {
  database:
    { readonly uuid: string; readonly name: string; jurisdiction: string | null } | undefined;
  /** The names of the applied migrations. */
  readonly migrations: string[];
  /** What the live version is bound to. Without one there is no server. */
  bindings: readonly Binding[] | undefined;
  secrets: readonly string[];
  domain: { readonly hostname: string; readonly service: string } | undefined;
  /** Whether the version that is uploaded next fails at every address. */
  isNextBroken: boolean;
  isBroken: boolean;
}

/** The fake, and what was asked. */
export interface FakeServerAccount {
  readonly fetch: Fetch;
  readonly clock: Clock;
  readonly account: ServerAccount;
  /** Every request to the API that changes something, in order. */
  readonly changes: readonly string[];
}

/** The address of the live server in these tests. */
export const LIVE = "https://api.hoglit.com";

/** Returns an account without a server. */
export async function createServerAccount(): Promise<FakeServerAccount> {
  const { server } = startWholeServer(await openTestGoogle());
  const changes: string[] = [];
  let time = 0;
  const account: ServerAccount = {
    database: undefined,
    migrations: [],
    bindings: undefined,
    secrets: [],
    domain: undefined,
    isNextBroken: false,
    isBroken: false,
  };
  return {
    account,
    changes,
    clock: {
      now: () => time,
      wait: (milliseconds) => {
        time += milliseconds;
        return Promise.resolve();
      },
    },
    fetch: async (input, init) => {
      const { method, url } = new Request(input, init);
      if (url.startsWith(LIVE)) {
        if (account.isBroken) return new Response("error 1101", { status: 500 });
        return server.ask(url.slice(LIVE.length), init);
      }
      const step = `${method} ${url.replace(/^.*\/accounts\/[0-9a-f]+/, "")}`;
      if (method !== "GET" && !step.endsWith("/query")) changes.push(step);
      const result = await answerStep(step, init?.body, account);
      if (result !== undefined) return Response.json({ success: true, result });
      const errors = [{ code: 10007, message: `There is no ${step}` }];
      return Response.json({ success: false, errors }, { status: 404 });
    },
  };
}

/** Returns the result of one request, and `undefined` for what is not there. */
async function answerStep(step: string, body: unknown, account: ServerAccount): Promise<unknown> {
  const script = "/workers/scripts/hoglit-server";
  if (step.startsWith("GET /d1/database?")) {
    return account.database === undefined ? [] : [account.database];
  }
  if (step.startsWith("GET /workers/domains?")) {
    return account.domain === undefined ? [] : [account.domain];
  }
  switch (step) {
    case "POST /d1/database": {
      const { name, jurisdiction } = readJson(body);
      account.database = {
        uuid: "made-up-database",
        name: String(name),
        jurisdiction: jurisdiction === "eu" ? jurisdiction : null,
      };
      return account.database;
    }
    case "POST /d1/database/made-up-database/query":
      return runQuery(String(readJson(body)["sql"]), account);
    case `PUT ${script}`:
      return takeUpload(body, account);
    case `GET ${script}/settings`:
      return account.bindings === undefined
        ? undefined
        : {
            bindings: [
              ...account.bindings,
              ...account.secrets.map((name) => ({ type: "secret_text", name })),
            ],
          };
    case `GET ${script}/deployments`:
      return account.bindings === undefined
        ? undefined
        : { deployments: [{ versions: [{ version_id: "before", percentage: 100 }] }] };
    case `POST ${script}/deployments`:
      account.isBroken = false;
      return {};
    case "PUT /workers/domains":
      account.domain = readJson(body) as NonNullable<ServerAccount["domain"]>; // because our own code wrote it
      return {};
    case `POST ${script}/subdomain`:
    case `PUT ${script}/schedules`:
      return {};
    default:
      return undefined;
  }
}

function readJson(body: unknown): Record<string, unknown> {
  return JSON.parse(String(body)) as Record<string, unknown>; // because our own code wrote it
}

/** Remembers a migration by the line that comes with it, and tells which there are. */
function runQuery(sql: string, { migrations }: ServerAccount): unknown {
  const applied = /INSERT INTO d1_migrations \(name\) VALUES \('([^']+)'\)/.exec(sql)?.[1];
  if (applied !== undefined) migrations.push(applied);
  const results = sql.startsWith("SELECT") ? migrations.map((name) => ({ name })) : [];
  return [{ results }];
}

/** Takes a version as Cloudflare does: a binding that is to be kept has to be there. */
async function takeUpload(body: unknown, account: ServerAccount): Promise<unknown> {
  if (!(body instanceof FormData)) return undefined;
  const { bindings, main_module: name } = readJson(body.get("metadata")) as {
    bindings: readonly Binding[];
    main_module: string;
  }; // because our own code wrote it
  const code = body.get(name);
  if (!(code instanceof File) || (await code.text()) === "") return undefined;
  const before = account.bindings ?? [];
  const next = bindings.map((binding) =>
    binding["type"] === "inherit" ? before.find((one) => one["name"] === binding["name"]) : binding,
  );
  if (next.includes(undefined)) return undefined;
  account.bindings = next.filter((binding) => binding !== undefined);
  account.isBroken = account.isNextBroken;
  return {};
}
