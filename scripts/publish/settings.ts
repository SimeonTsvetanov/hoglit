// The two settings of a publication. They come from the environment only: the token is a secret, and the number of the
// account is a detail of its owner. Neither may stand in the repository or in what the command prints.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** Who publishes. */
export interface Settings {
  /** Lets its holder change the Workers of the account. */
  readonly apiToken: string;
  readonly accountId: string;
}

/** The settings as they were found: nobody has looked yet whether they are there. */
export type FoundSettings = Readonly<Record<keyof Settings, string | undefined>>;

/** Setting → its variable, and the form of a value that can be right. Any other would fail later, and say less. */
const VARIABLES = {
  apiToken: {
    name: "CLOUDFLARE_API_TOKEN",
    form: /^[\x21-\x7E]+$/, // Node repeats a header it cannot send in its error, so a line break would print the token.
    meaning: "a token without a space or a line break in it",
  },
  accountId: {
    name: "CLOUDFLARE_ACCOUNT_ID",
    form: /^[0-9a-f]{32}$/,
    meaning: "32 signs from 0-9 and a-f",
  },
} as const;

/**
 * Reads both variables and removes them from the environment, so that the build, which starts afterwards, does not inherit
 * them and nothing in it prints them by accident.
 *
 * That is no wall against a hostile package: on Linux a program can still read the environment with which its parent
 * process was started.
 */
export function takeSettings(environment: NodeJS.ProcessEnv): FoundSettings {
  const found = {
    apiToken: environment[VARIABLES.apiToken.name],
    accountId: environment[VARIABLES.accountId.name],
  };
  for (const { name } of Object.values(VARIABLES)) Reflect.deleteProperty(environment, name);
  return found;
}

/**
 * Returns the settings when both can be right.
 *
 * @throws {@link ExpectedFailure} that names each variable that is missing or cannot be right, and never its value.
 */
export function requireSettings({ apiToken = "", accountId = "" }: FoundSettings): Settings {
  const problems = [
    findProblem(VARIABLES.apiToken, apiToken),
    findProblem(VARIABLES.accountId, accountId),
  ].filter((problem) => problem !== undefined);
  if (problems.length === 0) return { apiToken, accountId };
  throw new ExpectedFailure(
    `${problems.join("; ")}. How to set them: docs/STACK.md, "Publishing the app".`,
  );
}

function findProblem(
  { name, form, meaning }: (typeof VARIABLES)[keyof typeof VARIABLES],
  value: string,
): string | undefined {
  if (form.test(value)) return undefined;
  return `${name} ${value === "" ? "is not set" : "is wrong"} (${meaning})`;
}
