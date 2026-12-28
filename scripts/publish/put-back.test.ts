// The way back after a publication that failed, against a made-up Cloudflare. A person reads the last sentence of the command
// and then either leaves the app alone or repairs it by hand, so what it says has to be true.
import { describe, expect, it } from "vitest";
import { DEPLOYMENTS, PUBLICATION, PUTTING_BACK } from "./test/fake-api.ts";
import {
  createFakeCloudflare,
  type FakeCloudflare,
  type OwnAnswer,
  withOwnAnswer,
} from "./test/fake-cloudflare.ts";
import { NEW, publish, publishOldBuild, readPage } from "./test/publications.ts";

const BROKEN = "/assets/index-2.css";
const IS_BACK =
  "The version from before is back: every address that answered before the publication answers the same again.";

const loseConnection: OwnAnswer["answer"] = () => Promise.reject(new TypeError("fetch failed"));
/** Does what is asked, but the answer never arrives. */
const loseAnswer: OwnAnswer["answer"] = async (askFake) => {
  await askFake();
  throw new TypeError("fetch failed");
};
/** Does what is asked, but the answer ends in the middle. */
const breakOff: OwnAnswer["answer"] = async (askFake) => {
  await askFake();
  return new Response('{ "success": tr');
};
const answerBadGateway: OwnAnswer["answer"] = () =>
  Promise.resolve(new Response("<h1>Bad gateway</h1>", { status: 502 }));

/** Lets Cloudflare name the versions of now again when it is asked after the publication: its list lags behind. */
function withStaleList(cloudflare: FakeCloudflare): FakeCloudflare {
  const result = { deployments: [...cloudflare.account.deployments] };
  const answer = (): Promise<Response> => Promise.resolve(Response.json({ success: true, result }));
  return withOwnAnswer(cloudflare, { step: DEPLOYMENTS, turn: 2, answer });
}

/** Expects that readers have the old version, and that the report says so. */
async function expectOldVersion(cloudflare: FakeCloudflare, report: string): Promise<void> {
  expect(report).toContain(IS_BACK);
  expect(await readPage(cloudflare)).toContain("<title>1</title>");
}

describe("the old version", () => {
  it("is waited for, because the edge needs time for the way back too", async () => {
    const cloudflare = await publishOldBuild({ brokenFile: BROKEN, delay: 12_000 });
    const start = cloudflare.clock.now();
    await expectOldVersion(cloudflare, await publish(cloudflare, NEW));
    expect(cloudflare.clock.now() - start).toBe(255_000); // four minutes for the new version, then 15 seconds for the old one
  });

  it("comes back also after a mistake of our own, and the sentence about it is not lost", async () => {
    const cloudflare = await publishOldBuild({ brokenFile: BROKEN });
    const wait = (): Promise<void> => Promise.reject(new TypeError("a mistake of our own"));
    const clock = { ...cloudflare.clock, wait };
    const report = await publish({ ...cloudflare, clock }, NEW);
    expect(report).toContain("TypeError: a mistake of our own");
    await expectOldVersion(cloudflare, report);
  });

  it("comes back whatever the list of versions says once the publication succeeded", async () => {
    const cloudflare = await publishOldBuild({ brokenFile: BROKEN });
    await expectOldVersion(cloudflare, await publish(withStaleList(cloudflare), NEW));
  });

  it.each([
    { name: "was silent", answer: loseConnection },
    { name: "answered with a fault of the server", answer: answerBadGateway },
  ])(
    "is reported as back although one address $name before the publication",
    async ({ answer }) => {
      const cloudflare = await publishOldBuild({ brokenFile: BROKEN });
      const step = "GET https://app.example.com/icon.svg";
      const passing = withOwnAnswer(cloudflare, { step, answer });
      await expectOldVersion(cloudflare, await publish(passing, NEW));
    },
  );

  it.each([
    { name: "was lost", answer: loseAnswer },
    { name: "broke off", answer: breakOff },
  ])("is reported as back when only the answer about it $name", async ({ answer }) => {
    const cloudflare = await publishOldBuild({ brokenFile: BROKEN });
    const report = await publish(withOwnAnswer(cloudflare, { step: PUTTING_BACK, answer }), NEW);
    await expectOldVersion(cloudflare, report);
  });

  // Only the old page names this style, and only the old service worker this script; the new build has neither.
  it.each(["/assets/index-1.css", "/assets/index-1.js", "/service-worker.js"])(
    "is not reported as back when its file %s is lost",
    async (path) => {
      const cloudflare = await publishOldBuild({ brokenFile: BROKEN });
      const answer: OwnAnswer["answer"] = (askFake) => {
        cloudflare.account.faults = { brokenFile: path };
        return askFake();
      };
      const report = await publish(withOwnAnswer(cloudflare, { step: PUTTING_BACK, answer }), NEW);
      expect(report).toContain(`was put back, but ${path} answers otherwise than before`);
      expect(report).toContain("Choose the version from before by hand");
    },
  );

  it("is not reported as back when a browser gets another page than before", async () => {
    const cloudflare = await publishOldBuild();
    const answer: OwnAnswer["answer"] = (askFake) => {
      cloudflare.account.faults = { analytics: "always" }; // from now on, so the page of before had no script in it
      return askFake();
    };
    const watched = withOwnAnswer(cloudflare, { step: PUBLICATION, answer });
    expect(await publish(watched, NEW)).toContain(
      "was put back, but / answers a browser otherwise than before the publication",
    );
  });

  it("has to be chosen by hand when Cloudflare refuses to show it", async () => {
    const cloudflare = await publishOldBuild({ brokenFile: BROKEN, refuses: "putting back" });
    const report = await publish(cloudflare, NEW);
    expect(report).toContain("The version from before may NOT be back");
    expect(report).toContain("Workers & Pages, hoglit-app, Deployments, Rollback");
    expect(report).toContain("What went wrong: Cloudflare refused to put a version back");
  });

  it("is not reported as back after a refusal, whatever the list of versions says", async () => {
    const faults = { domainOwner: "another", refuses: "putting back", delay: 12_000 } as const;
    const cloudflare = await publishOldBuild(faults);
    const report = await publish(withStaleList(cloudflare), NEW);
    expect(report).not.toContain(IS_BACK);
    expect(report).toContain("What went wrong: Cloudflare refused to put a version back");
  });

  it("is not reported as back while the edge only has not come to the new one yet", async () => {
    // The address belongs to another Worker, so the publication fails before the edge had time to change.
    const faults = { domainOwner: "another", refuses: "putting back", delay: 12_000 } as const;
    const cloudflare = await publishOldBuild(faults);
    const report = await publish(cloudflare, NEW);
    expect(await readPage(cloudflare)).toContain("<title>1</title>");
    expect(report).not.toContain(IS_BACK);
    expect(report).toContain("The version from before may NOT be back");
  });

  it("does not exist at the first publication, and the report says what to do instead", async () => {
    const report = await publish(createFakeCloudflare({ brokenFile: "/icon.svg" }), NEW);
    expect(report).toContain("There was no version before this one");
    expect(report).toContain("readers may have the new one, unproved");
    expect(report).toContain("run `pnpm publish:app` again");
  });
});

describe("a request to publish without a clear answer", () => {
  it("is taken for a no only when Cloudflare says no", async () => {
    const cloudflare = await publishOldBuild({ refuses: "publication" });
    expect(await publish(cloudflare, NEW)).toContain("Cloudflare did not publish the new version");
    expect(cloudflare.steps).not.toContain(PUTTING_BACK);
  });

  it.each([
    { name: "no answer", answer: loseConnection },
    { name: "a fault on Cloudflare's side", answer: answerBadGateway },
  ])("is not called a no after $name: it may still take effect", async ({ answer }) => {
    const cloudflare = await publishOldBuild();
    const report = await publish(withOwnAnswer(cloudflare, { step: PUBLICATION, answer }), NEW);
    expect(report).toContain(
      "still shows the version from before, but the request may yet take effect",
    );
    expect(report).toContain("Run `pnpm publish:check` in a few minutes");
    expect(cloudflare.steps).not.toContain(PUTTING_BACK);
  });

  it("leads back when the new version is live and only the answer broke off", async () => {
    const cloudflare = await publishOldBuild();
    const own = { step: PUBLICATION, answer: breakOff };
    const report = await publish(withOwnAnswer(cloudflare, own), NEW);
    expect(report).toContain("Cloudflare answered HTTP 200 when asked to publish the version, but");
    await expectOldVersion(cloudflare, report);
  });

  it("does not speak of a version from before at the first publication", async () => {
    const own = { step: PUBLICATION, answer: loseConnection };
    const report = await publish(withOwnAnswer(createFakeCloudflare(), own), NEW);
    expect(report).toContain("There was no version before this one");
    expect(report).not.toContain("still shows the version from before");
  });

  it("leads back also when Cloudflare cannot say which version is live", async () => {
    const cloudflare = await publishOldBuild({ losesAnswer: true });
    const own = { step: DEPLOYMENTS, turn: 2, answer: answerBadGateway };
    await expectOldVersion(cloudflare, await publish(withOwnAnswer(cloudflare, own), NEW));
  });
});
