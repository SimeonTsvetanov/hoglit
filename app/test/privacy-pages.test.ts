// The privacy page in the app as it ships. What it says is tested in scripts/public/privacy-page.test.ts.
import { join } from "node:path";
import { APP_LANGUAGES, privacyPath, textPagePath } from "@app/core/contracts";
import { createServer } from "vite";
import { describe, expect, it, onTestFinished } from "vitest";
import {
  NOT_FOUND_PAGE,
  NOT_KEPT_NOTE,
  SIGNED_IN_PAGE,
  SIGNED_IN_SCRIPT,
} from "../build/addresses.ts";
import { SECURITY_POLICY } from "../build/security-policy.ts";
import { headersOf } from "../build/server-headers.ts";
import { buildInMemory } from "./build-app.ts";

const APP_ROOT = join(import.meta.dirname, "..");

describe("the built app", async () => {
  const files = await buildInMemory({ root: APP_ROOT });
  /** Returns what the server answers at an address with a file name. */
  const fileAt = (address: string): string | undefined => files.get(address.slice(1));

  /** Takes out the small script that shows the look chosen in the app. A page has it once. */
  const withoutLook = (page: string): string =>
    page.replace(/<script src="\/assets\/first-look-[\w-]+\.js"><\/script>/, "");

  const addresses = APP_LANGUAGES.flatMap((language) =>
    [
      privacyPath(language),
      textPagePath("terms", language),
      textPagePath("delete-profile", language),
    ].map((address) => ({ address, language })),
  );

  it.each(addresses)(
    "has the page $address, with its policy first and no script but that of the look",
    ({ address, language }) => {
      const page = fileAt(`${address}index.html`) ?? "";
      const [, first = ""] = /<head>\s*(<[^>]*>)/.exec(page) ?? [];
      expect(first.replaceAll("&#39;", "'")).toContain(`content="${SECURITY_POLICY}"`);
      expect(page).toContain(`<html lang="${language}"`);
      expect(withoutLook(page)).not.toMatch(/<script|modulepreload|start-note/);
    },
  );

  it("has a style file for it, named after its content", () => {
    const [, style = ""] =
      /rel="stylesheet"[^>]* href="([^"]*)"/.exec(fileAt("/privacy/index.html") ?? "") ?? [];
    expect(style).toMatch(/^\/assets\/privacy-page-.*\.css$/);
    expect(fileAt(style)).toBeDefined();
  });

  it("still has a page of its own, with its script and its start note", () => {
    const page = fileAt("/index.html");
    expect(page).toMatch(/<script type="module"[^>]* src="\/assets\/index-/);
    expect(page).toContain('class="start-note"');
  });

  it("has the note that stands in for the page, in every language and with no script but that of the look", () => {
    const note = fileAt(`${NOT_KEPT_NOTE}index.html`) ?? "";
    for (const language of APP_LANGUAGES) expect(note).toContain(`<p lang="${language}">`);
    expect(note).toContain('<a href="/">');
    expect(withoutLook(note)).not.toMatch(/<script|modulepreload/);
  });

  it("has the page that Google sends the reader back to, with one small script and none of the app", () => {
    const page = withoutLook(fileAt(SIGNED_IN_PAGE) ?? "");
    expect(page.match(/<script[^>]*>/g)).toEqual([`<script src="${SIGNED_IN_SCRIPT}">`]);
    expect(page).not.toContain("modulepreload");
    expect(fileAt(SIGNED_IN_SCRIPT)).toContain("sign-in-answer");
    expect(fileAt("/service-worker.js")).not.toContain("signed-in");
  });

  it("has no page that Cloudflare may change on the way, or it would not fit its hash", () => {
    const pages = [...files.keys()].filter((name) => name.endsWith(".html"));
    expect(pages).toHaveLength(4 + addresses.length);
    for (const page of pages) {
      const address = `/${page.replace(/index\.html$|\.html$/, "")}`;
      expect(headersOf(address)["Cache-Control"], address).toContain("no-transform");
    }
  });

  it("knows them all in the service worker, under the addresses that a reader opens", () => {
    const worker = fileAt("/service-worker.js") ?? "";
    const kept = [...worker.matchAll(/"address":\s*"([^"]*)"|address:\s*[`"]([^`"]*)[`"]/g)].map(
      ([, one, other]) => one ?? other,
    );
    expect(kept).toEqual(
      expect.arrayContaining(["/", NOT_KEPT_NOTE, ...APP_LANGUAGES.map(privacyPath)]),
    );
    expect(kept.filter((address) => address?.endsWith("index.html"))).toEqual([]);
    expect(kept).not.toContain("/404.html"); // only the server sends it, at whatever address was asked for
  });

  it("has a page for an address that we do not have, in every language, with the way into the app", () => {
    const page = fileAt(NOT_FOUND_PAGE) ?? "";
    for (const language of APP_LANGUAGES) expect(page).toContain(`<section lang="${language}">`);
    expect(page).toContain('class="open-app" href="/"');
  });
});

it("the page is there while developing too, and not the app in its place; so is the first look", async () => {
  const server = await createServer({
    root: APP_ROOT,
    logLevel: "silent",
    server: { port: 0, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  onTestFinished(() => server.close());
  await server.listen();
  const [address = ""] = server.resolvedUrls?.local ?? [];
  const read = async (path: string): Promise<string> =>
    (await fetch(new URL(path, address))).text();
  expect(await read("/privacy/bg/")).toContain('<html lang="bg"');
  const app = await read("/");
  expect(app).toContain('<div id="app">');
  expect(app).toContain('<script src="/first-look.js">');
  expect(await read("/first-look.js")).toContain("--look-bar");
});
