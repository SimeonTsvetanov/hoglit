// What a publication of the server asks of Cloudflare about its program, one function per request. The forms are those of the API
// description (https://developers.cloudflare.com/api/, read on 2026-12-26) and of "Multipart upload metadata".
import { z } from "zod";
import { type AskCloudflare, Refusal } from "../ask-cloudflare.ts";
import { SERVER_WORKER_NAME } from "../target.ts";
import type { ServerConfiguration } from "./configuration.ts";

const SCRIPT = `/scripts/${SERVER_WORKER_NAME}`;
/** The name of the one module in the upload. */
const MODULE = "server.js";
/** Says how many migrations the bound database has. The server does not read it; the next publication does. */
const DATABASE_STEPS = "DATABASE_STEPS";

/** A database with its migrations applied. */
export interface ReadyDatabase {
  readonly id: string;
  /** How many migrations it has. */
  readonly steps: number;
}

/** What is uploaded. */
export interface ServerVersion {
  readonly code: string;
  readonly configuration: ServerConfiguration;
  /** Missing when the server keeps the one it has: then no permission for databases is needed. */
  readonly database?: ReadyDatabase;
}

/**
 * Makes a version of the server and shows it to everybody: `PUT …/scripts/{script_name}`.
 *
 * The secrets stay as they are. They are never sent from here, so nobody who publishes has to know them.
 */
export async function uploadServer(ask: AskCloudflare, version: ServerVersion): Promise<void> {
  const body = new FormData();
  body.append("metadata", JSON.stringify(describeServer(version)));
  body.append(MODULE, new File([version.code], MODULE, { type: "application/javascript+module" }));
  await ask({ purpose: "publish the server", method: "PUT", path: SCRIPT, body }, z.unknown());
}

/** Returns the metadata of an upload. */
export function describeServer({
  configuration,
  database,
}: Omit<ServerVersion, "code">): Readonly<Record<string, unknown>> {
  const [{ binding }] = configuration.d1_databases;
  const databaseBindings =
    database === undefined
      ? [binding, DATABASE_STEPS].map((name) => ({ type: "inherit", name }))
      : [
          { type: "d1", name: binding, database_id: database.id },
          { type: "plain_text", name: DATABASE_STEPS, text: String(database.steps) },
        ];
  return {
    main_module: MODULE,
    compatibility_date: configuration.compatibility_date,
    observability: configuration.observability,
    keep_bindings: ["secret_text"],
    bindings: [
      ...Object.entries(configuration.vars).map(([name, text]) => ({
        type: "plain_text",
        name,
        text,
      })),
      ...configuration.ratelimits.map((limit) => ({ type: "ratelimit", ...limit })),
      ...databaseBindings,
    ],
  };
}

/** What the live server has beside its code. */
export interface LiveSettings {
  /** How many migrations its database has. */
  readonly databaseSteps: number;
  /** The names of its secrets. Cloudflare never shows their values. */
  readonly secrets: readonly string[];
}

/**
 * Reads what the live server is bound to: `GET …/scripts/{script_name}/settings`.
 *
 * @returns `undefined` when there is no server yet.
 */
export async function readLiveSettings(ask: AskCloudflare): Promise<LiveSettings | undefined> {
  try {
    const { bindings } = await ask(
      {
        purpose: "say what the server is bound to",
        method: "GET",
        path: `${SCRIPT}/settings`,
      },
      z.object({
        bindings: z.array(
          z.object({ type: z.string(), name: z.string(), text: z.string().optional() }),
        ),
      }),
    );
    return {
      databaseSteps: Number(bindings.find(({ name }) => name === DATABASE_STEPS)?.text ?? 0),
      secrets: bindings.filter(({ type }) => type === "secret_text").map(({ name }) => name),
    };
  } catch (error) {
    if (error instanceof Refusal && error.status === 404) return undefined;
    throw error;
  }
}

/** Sets when Cloudflare wakes the server by itself, and closes the addresses that every Worker gets at `workers.dev`. */
export async function settleServer(
  ask: AskCloudflare,
  { triggers, workers_dev: enabled, preview_urls: previews }: ServerConfiguration,
): Promise<void> {
  await ask(
    {
      purpose: "close the server's address at workers.dev",
      method: "POST",
      path: `${SCRIPT}/subdomain`,
      body: { enabled, previews_enabled: previews },
    },
    z.unknown(),
  );
  await ask(
    {
      purpose: "set when the server wakes by itself",
      method: "PUT",
      path: `${SCRIPT}/schedules`,
      body: triggers.crons.map((cron) => ({ cron })),
    },
    z.unknown(),
  );
}
