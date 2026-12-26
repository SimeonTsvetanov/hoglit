// The two ways to publish the server. Setting it up needs a token for databases and is done by hand: the first time, and
// whenever there is a new migration. Every other publication changes only the code, proves it, and puts the old one back when
// the proof fails.
import { ExpectedFailure } from "../../shared/expected-failure.ts";
import type { AskCloudflare } from "../ask-cloudflare.ts";
import { attachDomain, readLiveVersions, showVersions, type VersionShare } from "../cloudflare.ts";
import { type Clock, lookAgain } from "../look-again.ts";
import { SERVER_WORKER_NAME } from "../target.ts";
import type { ServerConfiguration } from "./configuration.ts";
import { applyMigrations, findOrCreateDatabase, type Migration } from "./database.ts";
import { findServerProblems, type LiveServer } from "./prove-server.ts";
import { type LiveSettings, readLiveSettings, settleServer, uploadServer } from "./worker.ts";

/** What a publication of the server works with. */
export interface ServerPublication {
  readonly ask: AskCloudflare;
  readonly code: string;
  readonly configuration: ServerConfiguration;
  readonly migrations: readonly Migration[];
  readonly live: LiveServer;
  readonly clock: Clock;
  /** Takes one line about each step that is done. */
  readonly say: (line: string) => void;
}

/** The secret without which nobody can sign in. Its owner makes it at Cloudflare, and nobody else sees it. */
const ACCOUNT_KEY = "ACCOUNT_KEY";

/**
 * Prepares everything the server needs and uploads it: the database, its new migrations, the address and the hour at which it
 * wakes by itself. What is there already stays, so it can be repeated.
 *
 * It proves nothing: {@link publishServer} does.
 */
export async function setUpServer(publication: ServerPublication): Promise<void> {
  const { ask, code, configuration, migrations, live, say } = publication;
  const id = await findOrCreateDatabase(ask, configuration.d1_databases[0]);
  const applied = await applyMigrations(ask, id, migrations);
  say(applied.length === 0 ? "the database has every migration" : `applied ${applied.join(", ")}`);
  await uploadServer(ask, { code, configuration, database: { id, steps: migrations.length } });
  await settleServer(ask, configuration);
  await attachDomain(ask, new URL(live.address).hostname, SERVER_WORKER_NAME);
  say(`uploaded, and ${live.address} leads to it; not proved yet: run \`pnpm publish:server\``);
}

/**
 * Publishes the code of the server and proves that it answers.
 *
 * @throws {@link ExpectedFailure} when the server was not set up for this code, or a step fails. It says what is live now.
 */
export async function publishServer(publication: ServerPublication): Promise<void> {
  const { ask, code, configuration, live, clock, say } = publication;
  const settings = requireSetUp(await readLiveSettings(ask), publication.migrations);
  const before = await readLiveVersions(ask, SERVER_WORKER_NAME);
  await uploadServer(ask, { code, configuration });
  await settleServer(ask, configuration);
  say("published the server; now it is asked");
  const [problem] = await lookAgain(() => findServerProblems(live), clock);
  if (problem !== undefined) {
    throw new ExpectedFailure(
      `${problem.address} ${problem.problem}.\n${await putServerBack(ask, before)}`,
    );
  }
  say(`${live.address} answers as it should`);
  if (!settings.secrets.includes(ACCOUNT_KEY)) {
    say(
      `nobody can sign in yet: the secret ${ACCOUNT_KEY} is missing (docs/STACK.md, "The server")`,
    );
  }
}

/** Refuses code that expects more of the database than the live one has. */
function requireSetUp(
  settings: LiveSettings | undefined,
  migrations: readonly Migration[],
): LiveSettings {
  if (settings?.databaseSteps === migrations.length) return settings;
  const has = settings === undefined ? "There is no server yet" : "The database lacks a migration";
  throw new ExpectedFailure(
    `${has}, so nothing was published. Run \`pnpm publish:server --set-up\` with a token that may also edit databases ` +
      '(docs/STACK.md, "The server"), then publish again.',
  );
}

async function putServerBack(
  ask: AskCloudflare,
  before: readonly VersionShare[] | undefined,
): Promise<string> {
  const byHand = `Choose it by hand: Cloudflare's dashboard, Workers & Pages, ${SERVER_WORKER_NAME}, Deployments, Rollback.`;
  if (before === undefined) return "There was no version before this one, so none was put back.";
  try {
    await showVersions(ask, before, SERVER_WORKER_NAME);
    return `The version from before was put back. If the server still fails, the cause lies elsewhere. ${byHand}`;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `The version from before may NOT be back. ${byHand} What went wrong: ${reason}`;
  }
}
