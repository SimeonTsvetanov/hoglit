// What each option of the command does. Everything it reaches outside itself is handed over, so a test sees that a dry run
// asks nobody and that the check publishes nothing.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { type AskCloudflare, connectToCloudflare, type Fetch } from "./ask-cloudflare.ts";
import type { LiveTarget } from "./ask-live.ts";
import type { BuiltFile } from "./built-files.ts";
import { describeSuccess, findDifferences, refuseDifferences } from "./live-check.ts";
import type { Clock } from "./look-again.ts";
import { refuseOpenFacts } from "./open-facts.ts";
import { describePlan } from "./plan.ts";
import { publishApp } from "./publish-app.ts";
import { requireSettings, takeSettings } from "./settings.ts";
import type { Target } from "./target.ts";

/** The world outside the command. */
export interface Surroundings {
  readonly environment: NodeJS.ProcessEnv;
  readonly target: Target;
  /** Builds it from the code that lies here. */
  readonly build: () => readonly BuiltFile[];
  readonly fetch: Fetch;
  readonly clock: Clock;
  readonly print: (text: string) => void;
  /** What belongs to the publication and comes after its proof. */
  readonly afterwards?: (ask: AskCloudflare, say: (line: string) => void) => Promise<void>;
}

/**
 * Carries out the command.
 *
 * @param options - What was typed after it: nothing, `--dry-run` or `--check`.
 * @throws {@link ExpectedFailure} for any other option, and when the step that was asked for fails.
 */
export async function carryOut(options: string, surroundings: Surroundings): Promise<void> {
  const { environment, target, build, fetch, clock, print } = surroundings;
  const settings = takeSettings(environment); // for every option, because each of them starts a build
  const live: LiveTarget = { target, fetch };
  const say = (line: string): void => {
    print(`publish: ${line}\n`);
  };
  switch (options) {
    case "": {
      // Before the build, so that a missing setting is said at once.
      const ask = connectToCloudflare(requireSettings(settings), fetch);
      const files = build();
      refuseOpenFacts(files);
      const today = new Date().toISOString().slice(0, 10);
      await publishApp({ files, today, live, ask, clock, say });
      await surroundings.afterwards?.(ask, say);
      return;
    }
    case "--dry-run":
      print(describePlan(build(), target));
      return;
    case "--check": {
      const files = build();
      refuseDifferences(
        await findDifferences(live, files),
        "Publish this commit, or check out the one that is live.",
      );
      say(describeSuccess(live, files));
      return;
    }
    default:
      throw new ExpectedFailure(
        `Publishing does not know "${options}": run \`${target.command}\`, or the same with ` +
          "`--dry-run` or `--check`.",
      );
  }
}
