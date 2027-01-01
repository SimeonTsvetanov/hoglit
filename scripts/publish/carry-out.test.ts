// What each option reaches: the build, Cloudflare, the live address. A dry run that publishes would look the same on the
// screen, so the requests are counted.
import { describe, expect, it } from "vitest";
import { describeFile } from "./built-files.ts";
import { carryOut } from "./carry-out.ts";
import { MADE_UP_SETTINGS, PUBLICATION, SESSION } from "./test/fake-api.ts";
import { createFakeCloudflare, type FakeCloudflare } from "./test/fake-cloudflare.ts";
import { NEW, OLD } from "./test/publications.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

/** Everything a run of the command left behind. */
interface Run {
  readonly printed: string;
  readonly builds: number;
  /** How many requests went out, to Cloudflare's API and to the live address. */
  readonly requests: number;
  /** What the build could read of the environment. */
  readonly environmentOfBuild: NodeJS.ProcessEnv;
}

const SETTINGS: NodeJS.ProcessEnv = {
  CLOUDFLARE_API_TOKEN: MADE_UP_SETTINGS.apiToken,
  CLOUDFLARE_ACCOUNT_ID: MADE_UP_SETTINGS.accountId,
};

/** Runs the command on a computer where both settings are there, unless the test gives others. */
async function run(
  options: string,
  { fetch, clock }: FakeCloudflare,
  { files = NEW, environment = SETTINGS } = {},
): Promise<Run> {
  const inherited = { ...environment, A: "1" };
  let environmentOfBuild: NodeJS.ProcessEnv = {};
  let [printed, builds, requests] = ["", 0, 0];
  await carryOut(options, {
    target: MADE_UP_TARGET,
    environment: inherited,
    build: () => {
      builds += 1;
      environmentOfBuild = { ...inherited };
      return files;
    },
    fetch: (input, init) => {
      requests += 1;
      return fetch(input, init);
    },
    clock,
    print: (text) => {
      printed += text;
    },
  });
  return { printed, builds, requests, environmentOfBuild };
}

describe("publish:app", () => {
  it("builds once and publishes those files", async () => {
    const cloudflare = createFakeCloudflare();
    const { printed, builds } = await run("", cloudflare);
    expect(builds).toBe(1);
    expect(cloudflare.steps).toContain(PUBLICATION);
    expect(printed).toMatch(
      /^publish: 0 files of the versions before .*\npublish: uploaded 6 new files of 6\n/,
    );
    expect(printed).toMatch(/publish: https:\S+ shows this build: 6 files compared\n$/);
  });

  it("says that a setting is missing before it builds or asks anybody", async () => {
    const cloudflare = createFakeCloudflare();
    let builds = 0;
    const running = carryOut("", {
      ...cloudflare,
      target: MADE_UP_TARGET,
      environment: {},
      build: () => {
        builds += 1;
        return NEW;
      },
      print: () => undefined,
    });
    await expect(running).rejects.toThrow("CLOUDFLARE_API_TOKEN is not set");
    expect(builds).toBe(0);
    expect(cloudflare.steps).toEqual([]);
  });

  it("asks nobody while a page shows a fact that is still open", async () => {
    const cloudflare = createFakeCloudflare();
    const page = describeFile("/privacy/index.html", Buffer.from("<p>[NAME]</p>"));
    await expect(run("", cloudflare, { files: [...NEW, page] })).rejects.toThrow(
      "Nothing was published: /privacy/index.html still shows [NAME]",
    );
    expect(cloudflare.steps).toEqual([]);
  });
});

describe("publish:app --dry-run", () => {
  it("builds, prints the plan and asks nobody", async () => {
    const { printed, builds, requests } = await run("--dry-run", createFakeCloudflare());
    expect(builds).toBe(1);
    expect(requests).toBe(0);
    expect(printed).toMatch(/^Worker hoglit-app /);
  });
});

describe("publish:check", () => {
  it("compares the live app with this build, without a setting and without a word to Cloudflare", async () => {
    const cloudflare = createFakeCloudflare();
    await run("", cloudflare);
    const steps = cloudflare.steps.length;
    const { printed, builds } = await run("--check", cloudflare, { environment: {} });
    expect(builds).toBe(1);
    expect(printed).toMatch(/^publish: https:\S+ shows this build: 6 files compared\n$/);
    expect(cloudflare.steps).toHaveLength(steps);
  });

  it("fails when another version is live, and changes nothing", async () => {
    const cloudflare = createFakeCloudflare();
    await run("", cloudflare, { files: OLD });
    await expect(run("--check", cloudflare)).rejects.toThrow(
      /^What is live is not as it should be: .*\nOther answers that are wrong too: \d+\.\nPublish this commit, or check out the one that is live\.$/s,
    );
    expect(cloudflare.steps.filter((step) => step === SESSION)).toHaveLength(1);
  });

  it("names a wrong setting first and does not advise to publish, also when another version is live", async () => {
    const cloudflare = createFakeCloudflare({ logsNetworkErrors: true });
    await expect(run("", cloudflare, { files: OLD })).rejects.toThrow();
    const checking = run("--check", cloudflare);
    await expect(checking).rejects.toThrow("Switch off Network Error Logging");
    await expect(checking).rejects.not.toThrow("Publish this commit");
  });
});

it.each(["", "--dry-run", "--check"])(
  "the build does not inherit the settings: %j",
  async (options) => {
    const cloudflare = createFakeCloudflare();
    await run("", cloudflare);
    expect((await run(options, cloudflare)).environmentOfBuild).toEqual({ A: "1" });
  },
);
