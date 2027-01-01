// What an app that is still open finds after a release: its own files, for two weeks.
import { expect, it } from "vitest";
import { createFakeCloudflare, type FakeCloudflare } from "./test/fake-cloudflare.ts";
import { makeBuild } from "./test/made-up-build.ts";
import { publish } from "./test/publications.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

const ask = ({ fetch }: FakeCloudflare, address: string) =>
  fetch(new URL(address, MADE_UP_TARGET.address));

const statusOf = async (cloudflare: FakeCloudflare, version: string): Promise<number> =>
  (await ask(cloudflare, `/assets/index-${version}.js`)).status;

it("keeps the files of every version of the last two weeks, each with its own content", async () => {
  const cloudflare = createFakeCloudflare();
  await publish(cloudflare, makeBuild("1"), "2026-12-01");
  await publish(cloudflare, makeBuild("2"), "2026-12-02");
  expect(await publish(cloudflare, makeBuild("3"), "2026-12-16")).toContain("4 files of the");
  expect(await (await ask(cloudflare, "/assets/index-1.js")).text()).toBe('start("1");');
  expect(await statusOf(cloudflare, "2")).toBe(200);

  // The first was left behind on the 2nd, the second on the 16th.
  await publish(cloudflare, makeBuild("4"), "2026-12-17");
  expect(await statusOf(cloudflare, "1")).toBe(404);
  expect(await statusOf(cloudflare, "2")).toBe(200);
  expect(await statusOf(cloudflare, "3")).toBe(200);
});

it("keeps them over a release that changes nothing, and leaves out what is built again", async () => {
  const cloudflare = createFakeCloudflare();
  await publish(cloudflare, makeBuild("1"));
  await publish(cloudflare, makeBuild("2"));
  expect(await publish(cloudflare, makeBuild("2"))).toContain("2 files of the versions before");
  expect(await publish(cloudflare, makeBuild("1"))).toContain("2 files of the versions before");
  expect(await statusOf(cloudflare, "2")).toBe(200);
});

it("never holds a release back: a broken file and a broken list are left out", async () => {
  const cloudflare = createFakeCloudflare();
  await publish(cloudflare, makeBuild("1"));
  await publish(cloudflare, makeBuild("2"));
  cloudflare.account.faults = { brokenFile: "/assets/index-2.css" };
  const report = await publish(cloudflare, makeBuild("3"));
  expect(report).toContain("3 files of the versions before");
  expect(report).toContain("shows this build");

  cloudflare.account.faults = { brokenFile: "/earlier-files.json" };
  expect(await publish(cloudflare, makeBuild("4"))).toContain("2 files of the versions before");
  expect(await statusOf(cloudflare, "3")).toBe(200);
});
