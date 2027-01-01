// What each option of `pnpm publish:server` does. Everything it reaches outside itself is handed over, so a test sees that a
// dry run asks nobody.
import { SERVER } from "@app/platform/profile";
import { ExpectedFailure } from "../../shared/expected-failure.ts";
import { connectToCloudflare } from "../ask-cloudflare.ts";
import type { Surroundings } from "../carry-out.ts";
import { requireSettings, takeSettings } from "../settings.ts";
import { readAppAddress, SERVER_WORKER_NAME } from "../target.ts";
import type { ServerConfiguration } from "./configuration.ts";
import type { Migration } from "./database.ts";
import { findServerProblems, type LiveServer } from "./prove-server.ts";
import { publishServer, setUpServer } from "./publish-server.ts";
import { describeServer } from "./worker.ts";

/** The world outside the command. */
export interface ServerSurroundings extends Omit<Surroundings, "build" | "target" | "afterwards"> {
  /** Packs the server from the code that lies here. */
  readonly bundle: () => Promise<string>;
  readonly configuration: ServerConfiguration;
  readonly migrations: readonly Migration[];
}

/**
 * Carries out the command.
 *
 * @param options - What was typed after it: nothing, `--set-up`, `--dry-run` or `--check`.
 * @throws {@link ExpectedFailure} for any other option, and when the step that was asked for fails.
 */
export async function carryOutServer(
  options: string,
  surroundings: ServerSurroundings,
): Promise<void> {
  const { environment, bundle, configuration, migrations, fetch, clock, print } = surroundings;
  const settings = takeSettings(environment); // for every option, because most of them start a build
  const live: LiveServer = {
    address: SERVER,
    appOrigin: new URL(readAppAddress()).origin,
    fetch,
  };
  const say = (line: string): void => {
    print(`publish: ${line}\n`);
  };
  switch (options) {
    case "":
    case "--set-up": {
      // Before the build, so that a missing setting is said at once.
      const ask = connectToCloudflare(requireSettings(settings), fetch);
      const parts = { ask, code: await bundle(), configuration, migrations, live, clock, say };
      await (options === "" ? publishServer(parts) : setUpServer(parts));
      return;
    }
    case "--dry-run": {
      const code = await bundle();
      say(`Worker ${SERVER_WORKER_NAME} at ${SERVER}, ${code.length.toLocaleString("en")} signs`);
      say(`migrations: ${migrations.map(({ name }) => name).join(", ")}`);
      print(`${JSON.stringify(describeServer({ configuration }), null, 2)}\n`);
      return;
    }
    case "--check": {
      const [problem] = await findServerProblems(live);
      if (problem !== undefined) {
        throw new ExpectedFailure(`${problem.address} ${problem.problem}.`);
      }
      say(`${SERVER} answers as it should`);
      return;
    }
    default:
      throw new ExpectedFailure(
        `Publishing the server does not know "${options}": run \`pnpm publish:server\` alone, or with --set-up, --dry-run ` +
          "or --check.",
      );
  }
}
