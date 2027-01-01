// Whole publications against a made-up Cloudflare (test/fake-cloudflare.ts), good ones and those that fail. What counts is
// always the same: what does a reader get afterwards? The way back has a file of its own: put-back.test.ts.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { connectToCloudflare } from "./ask-cloudflare.ts";
import type { BuiltFile } from "./built-files.ts";
import { openUploadSession, publishVersion, uploadGroup } from "./cloudflare.ts";
import { findDifferences } from "./live-check.ts";
import type { Faults } from "./test/fake-account.ts";
import { DEPLOYMENTS, MADE_UP_SETTINGS, PUBLICATION, SESSION, UPLOAD } from "./test/fake-api.ts";
import { createFakeCloudflare, withOwnAnswer } from "./test/fake-cloudflare.ts";
import { NEW, OLD, publish, publishOldBuild, readPage } from "./test/publications.ts";
import { makeUploadManifest } from "./upload-manifest.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

const cutHash = (file: BuiltFile): BuiltFile => ({ ...file, hash: file.hash.slice(0, 16) });

/** Returns an answer in the form that Cloudflare gives to a request it carried out. */
const agree = (result: unknown): Promise<Response> =>
  Promise.resolve(Response.json({ success: true, result }));

describe("a publication", () => {
  it("shows every file, on an account that never had the app", async () => {
    const cloudflare = createFakeCloudflare();
    expect(await publish(cloudflare, NEW)).toBe(
      [
        "0 files of the versions before stay for the apps that are open",
        "uploaded 6 new files of 6",
        "published; now every file is fetched and compared",
        "https://app.example.com/ shows this build: 6 files compared",
      ].join("\n"),
    );
    expect(await readPage(cloudflare)).toContain("<title>2</title>");
  });

  it("uploads only what is new, and attaches the address only once", async () => {
    const cloudflare = await publishOldBuild();
    expect(await publish(cloudflare, NEW)).toContain("uploaded 5 new files of 9"); // two are of before, and one is their list
    expect(cloudflare.steps.filter((step) => step === "PUT /domains")).toHaveLength(1);
  });

  it("uploads nothing when everything is there, and publishes all the same", async () => {
    const cloudflare = await publishOldBuild();
    const before = cloudflare.steps.length;
    expect(await publish(cloudflare, OLD)).toContain("uploaded 0 new files of 6");
    const steps = cloudflare.steps.slice(before);
    expect(steps).toContain(PUBLICATION);
    expect(steps).not.toContain(UPLOAD);
  });

  it("waits for an edge that still shows the old version", async () => {
    const cloudflare = await publishOldBuild({ delay: 12_000 });
    const start = cloudflare.clock.now();
    expect(await publish(cloudflare, NEW)).toContain("shows this build");
    expect(cloudflare.clock.now() - start).toBe(15_000);
  });

  it("opens a new upload each time, because a completion token is good for one version", async () => {
    const cloudflare = createFakeCloudflare();
    const ask = connectToCloudflare(MADE_UP_SETTINGS, cloudflare.fetch);
    await publish(cloudflare, NEW);
    const { jwt } = await openUploadSession(ask, makeUploadManifest(NEW), MADE_UP_TARGET.worker);
    await publishVersion(ask, jwt, MADE_UP_TARGET);
    await expect(publishVersion(ask, jwt, MADE_UP_TARGET)).rejects.toThrow(
      "the completion token is not valid",
    );

    expect(await publish(cloudflare, NEW)).toContain("shows this build");
    expect(cloudflare.steps.filter((step) => step === SESSION)).toHaveLength(3);
  });

  it("sends nothing with a hash that was cut short", async () => {
    const cloudflare = createFakeCloudflare();
    expect(await publish(cloudflare, NEW.map(cutHash))).toContain(
      "the hash is not 32 hex characters",
    );
    expect(cloudflare.steps).not.toContain(SESSION);
  });

  // The reason for the refusal above, and why a success of Cloudflare proves nothing.
  it("would succeed with a cut hash if we sent it, and the file would answer with an error", async () => {
    const cloudflare = await publishOldBuild();
    const ask = connectToCloudflare(MADE_UP_SETTINGS, cloudflare.fetch);
    const files = NEW.map((file) => (file.path.endsWith(".css") ? cutHash(file) : file));
    const { jwt } = await ask(
      {
        purpose: "open an upload past our own check",
        method: "POST",
        path: SESSION.replace("POST ", ""),
        body: { manifest: makeUploadManifest(files) },
      },
      z.object({ jwt: z.string() }),
    );
    const completionToken = await uploadGroup(ask, jwt, files);
    await publishVersion(ask, completionToken ?? "", MADE_UP_TARGET);

    const live = { target: MADE_UP_TARGET, fetch: cloudflare.fetch };
    expect(await findDifferences(live, files)).toEqual([
      { address: "/assets/index-2.css", problem: "answered HTTP 500 with 0 bytes, not 200" },
    ]);
  });

  it("does not take the address away from another Worker", async () => {
    const cloudflare = await publishOldBuild({ domainOwner: "website" });
    expect(await publish(cloudflare, NEW)).toContain(
      "app.example.com leads to the Worker website, not to hoglit-app",
    );
    expect(await readPage(cloudflare)).toContain("<title>1</title>");
  });
});

describe("the page that a browser gets", () => {
  it("stays as built, because its header forbids the edge to change it", async () => {
    const cloudflare = await publishOldBuild({ analytics: "unless forbidden" });
    expect(await publish(cloudflare, NEW)).toContain("shows this build");
  });

  it("is noticed when the edge writes into it all the same, though a plain request shows nothing", async () => {
    const cloudflare = await publishOldBuild({ analytics: "always" });
    const report = await publish(cloudflare, NEW);
    expect(report).toMatch(
      /What is live is not as it should be: \/ answered \d+ bytes that are not/,
    );
    expect(await readPage(cloudflare)).not.toContain("beacon");
  });
});

describe("a publication that fails", () => {
  it.each<{ name: string; faults: Faults; says: string; outcome: string }>([
    {
      name: "the upload is not opened",
      faults: { refuses: "session" },
      says: "Cloudflare refused to open an upload: HTTP 400",
      outcome: "Nothing was published",
    },
    {
      name: "the upload stops in the middle",
      faults: { refuses: "second group" },
      says: "Cloudflare refused to take a group of files: HTTP 400",
      outcome: "Nothing was published",
    },
    {
      name: "the version is refused",
      faults: { refuses: "publication" },
      says: "Cloudflare refused to publish the version: HTTP 400",
      outcome: "Cloudflare did not publish the new version",
    },
    {
      name: "the connection breaks after the version is live",
      faults: { losesAnswer: true },
      says: "Cloudflare did not answer when asked to publish the version: fetch failed",
      outcome: "The version from before is back",
    },
    {
      name: "a file answers with an error",
      faults: { brokenFile: "/assets/index-2.css" },
      says: "/assets/index-2.css answered HTTP 500 with 0 bytes, not 200",
      outcome: "The version from before is back",
    },
    {
      name: "Cloudflare makes browsers report again",
      faults: { logsNetworkErrors: true },
      says: "Switch off Network Error Logging at Cloudflare",
      outcome: "The version from before is back",
    },
  ])("changes nothing for readers when $name", async ({ faults, says, outcome }) => {
    const cloudflare = await publishOldBuild(faults);
    const report = await publish(cloudflare, NEW);

    expect(report).toContain(says);
    expect(report).toContain(outcome);
    for (const { address, content } of OLD) {
      const answer = await cloudflare.fetch(new URL(address, MADE_UP_TARGET.address));
      expect(answer.status, address).toBe(200);
      expect(await answer.text(), address).toBe(Buffer.from(content).toString());
    }
  });

  it.each([
    {
      name: "a first look at the versions is refused, so that none could be put back",
      own: { step: DEPLOYMENTS, answer: () => Promise.resolve(new Response("", { status: 502 })) },
      says: "Cloudflare refused to say which version is live: HTTP 502",
      next: SESSION,
    },
    {
      name: "a first look at the versions is not allowed",
      own: { step: DEPLOYMENTS, answer: () => Promise.resolve(new Response("", { status: 403 })) },
      says: "Cloudflare refused to say which version is live: HTTP 403",
      next: SESSION,
    },
    {
      name: "Cloudflare asks for a file that this build does not have",
      own: { step: SESSION, answer: () => agree({ jwt: "eyJ", buckets: [["f".repeat(32)]] }) },
      says: `a file with the hash ${"f".repeat(32)}, which this build does not have`,
      next: UPLOAD,
    },
    {
      name: "no token comes for the uploaded files",
      own: { step: UPLOAD, turn: 2, answer: () => agree({}) },
      says: "Cloudflare took every file and gave no token to publish them",
      next: PUBLICATION,
    },
  ])("stops before anything is published when $name", async ({ own, says, next }) => {
    const cloudflare = await publishOldBuild();
    const before = cloudflare.steps.length;
    const report = await publish(withOwnAnswer(cloudflare, own), NEW);

    expect(report).toContain(says);
    expect(report).toContain("Nothing was published: readers have what they had before.");
    expect(cloudflare.steps.slice(before)).not.toContain(next);
    expect(cloudflare.steps.slice(before)).not.toContain(PUBLICATION);
  });
});

describe("the token and the account", () => {
  it.each<Faults>([
    { refuses: "session" },
    { refuses: "second group" },
    { refuses: "publication" },
    { refuses: "putting back", losesAnswer: true },
  ])("never appear in what is printed, though Cloudflare repeats them: %o", async (faults) => {
    const cloudflare = await publishOldBuild(faults);
    const report = await publish(cloudflare, NEW);
    expect(report).toContain("(the account)");
    expect(report).not.toContain(MADE_UP_SETTINGS.apiToken);
    expect(report).not.toContain(MADE_UP_SETTINGS.accountId);
    expect(report).not.toContain("made-up.token");
  });
});
