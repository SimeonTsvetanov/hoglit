// Whole publications for tests: publish a made-up build on the made-up Cloudflare, and look at what a reader gets.
import { connectToCloudflare } from "../ask-cloudflare.ts";
import type { BuiltFile } from "../built-files.ts";
import { publishApp } from "../publish-app.ts";
import type { Faults } from "./fake-account.ts";
import { MADE_UP_SETTINGS } from "./fake-api.ts";
import { createFakeCloudflare, type FakeCloudflare } from "./fake-cloudflare.ts";
import { makeBuild } from "./made-up-build.ts";

/** Where the made-up app stands. */
export const MADE_UP_APP_ADDRESS = "https://app.example.com/";
/** What readers have before a publication. */
export const OLD: readonly BuiltFile[] = makeBuild("1");
/** What the publication brings. */
export const NEW: readonly BuiltFile[] = makeBuild("2");

/** Publishes a build and returns everything a person would see: the lines, and the failure if there is one. */
export async function publish(
  { fetch, clock }: FakeCloudflare,
  files: readonly BuiltFile[],
  today = "2026-12-31",
): Promise<string> {
  const lines: string[] = [];
  const ask = connectToCloudflare(MADE_UP_SETTINGS, fetch);
  const say = (line: string): void => {
    lines.push(line);
  };
  try {
    await publishApp({
      files,
      today,
      live: { appAddress: MADE_UP_APP_ADDRESS, fetch },
      ask,
      clock,
      say,
    });
  } catch (error) {
    // With the stack, because that is what Node prints of an error nobody foresaw.
    lines.push(error instanceof Error ? `${error.message}\n${String(error.stack)}` : String(error));
  }
  return lines.join("\n");
}

/** Returns a Cloudflare that shows the old build since an hour, and on which the next publication meets the faults. */
export async function publishOldBuild(faults: Faults = {}): Promise<FakeCloudflare> {
  const cloudflare = createFakeCloudflare();
  const report = await publish(cloudflare, OLD);
  if (!report.includes("shows this build")) throw new Error(report);
  cloudflare.account.clock += 3_600_000;
  cloudflare.account.faults = faults;
  return cloudflare;
}

/** Returns the page that a reader gets. */
export async function readPage({ fetch }: FakeCloudflare): Promise<string> {
  return (await fetch(MADE_UP_APP_ADDRESS)).text();
}
