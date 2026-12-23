import { describe, expect, it } from "vitest";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { requireSettings, takeSettings } from "./settings.ts";
import { MADE_UP_SETTINGS } from "./test/fake-api.ts";

const { apiToken, accountId } = MADE_UP_SETTINGS;

/** Returns the message with which the settings are refused. */
function refusalOf(environment: NodeJS.ProcessEnv): string {
  try {
    requireSettings(takeSettings(environment));
  } catch (error) {
    if (error instanceof ExpectedFailure) return error.message;
    throw error;
  }
  throw new Error("The settings were accepted.");
}

describe("takeSettings", () => {
  it("reads both and leaves neither for the build to inherit", () => {
    const environment = {
      CLOUDFLARE_API_TOKEN: apiToken,
      CLOUDFLARE_ACCOUNT_ID: accountId,
      A: "1",
    };
    expect(takeSettings(environment)).toEqual(MADE_UP_SETTINGS);
    expect(environment).toEqual({ A: "1" });
  });
});

describe("requireSettings", () => {
  it("returns both when they can be right", () => {
    expect(requireSettings(MADE_UP_SETTINGS)).toEqual(MADE_UP_SETTINGS);
  });

  it.each([
    { name: "nothing", environment: {}, missing: ["TOKEN is not set", "ID is not set"] },
    {
      name: "an empty token, which is what GitHub gives for a secret nobody added",
      environment: { CLOUDFLARE_API_TOKEN: "", CLOUDFLARE_ACCOUNT_ID: accountId },
      missing: ["TOKEN is not set"],
    },
    {
      name: "no account",
      environment: { CLOUDFLARE_API_TOKEN: apiToken },
      missing: ["ID is not set"],
    },
  ])("says in one line what to set when there is $name", ({ environment, missing }) => {
    const message = refusalOf(environment);
    for (const words of missing) expect(message).toContain(words);
    expect(message).toContain("docs/STACK.md");
    expect(message).not.toContain("\n");
  });

  it("refuses a token with a line break, and does not repeat it", () => {
    const message = refusalOf({
      CLOUDFLARE_API_TOKEN: `${apiToken}\n`,
      CLOUDFLARE_ACCOUNT_ID: accountId,
    });
    expect(message).toContain("CLOUDFLARE_API_TOKEN is wrong");
    expect(message).not.toContain(apiToken);
  });

  it("refuses an account that would lead to another address, and does not repeat it", () => {
    const wrong = `${accountId}/../x`;
    const message = refusalOf({ CLOUDFLARE_API_TOKEN: apiToken, CLOUDFLARE_ACCOUNT_ID: wrong });
    expect(message).toContain("CLOUDFLARE_ACCOUNT_ID is wrong");
    expect(message).not.toContain(accountId);
  });
});
