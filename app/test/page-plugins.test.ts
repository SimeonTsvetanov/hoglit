// The plugins that write into the page: the security policy with what it relies on, the start note, and the script that
// loads the page again.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { errorWordKeys } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { addSecurityPolicy, SECURITY_POLICY } from "../build/security-policy.ts";
import { addLoadAgain } from "../build/load-again.ts";
import { addStartNote } from "../build/start-note.ts";
import { writeFailure } from "../build/failure-words.ts";
import { buildMadeUpApp } from "./build-app.ts";

/** Returns the page as it ships. */
async function buildPage(files?: Readonly<Record<string, string>>): Promise<string> {
  const plugins = [addStartNote(), addLoadAgain(), addSecurityPolicy()];
  const built = await buildMadeUpApp(files === undefined ? { plugins } : { plugins, files });
  return built.get("index.html") ?? "";
}

describe("the security policy", () => {
  it("stands in the page before everything it governs", async () => {
    const [, first] = /<head>\s*(<[^>]*>)/.exec(await buildPage()) ?? [];
    const written = first?.replaceAll("&#39;", "'");
    expect(written).toBe(
      `<meta http-equiv="Content-Security-Policy" content="${SECURITY_POLICY}">`,
    );
  });

  // Written out a second time on purpose: what it allows was approved word by word (docs/DECISIONS.md, 2026-12-23, wave 1,
  // answer 5), and a new word in it needs a new decision.
  it("is the approved one: our own files, and pictures from memory", () => {
    expect(SECURITY_POLICY.split("; ")).toEqual([
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "font-src 'self'",
      "img-src 'self' blob:",
      "media-src 'self' blob:",
      "connect-src 'self' https://api.hoglit.com https://app.hoglit.com https://archive.org https://*.archive.org",
      "manifest-src 'self'",
      "worker-src 'self'",
      "base-uri 'none'",
      "form-action 'none'",
    ]);
  });
});

// The policy is the last of three walls around a book. This is the one that a single word could take away: the copied engine
// lets the frame of a book run scripts when its element has this attribute.
it("nobody but the tests unlocks the frame of a book", () => {
  const cwd = fileURLToPath(new URL("../..", import.meta.url));
  const paths = globSync("{app/index.html,{app/src,packages/*/src}/**/*.{ts,tsx}}", { cwd });
  // One of each kind, or a mistake in the pattern would look like a clean repository.
  expect(paths).toContain(join("packages", "engines", "src", "pages", "open-pages.ts"));
  expect(paths).toContain(join("app", "index.html"));
  expect(paths).toContainEqual(expect.stringMatching(/\.tsx$/));
  const unlocking = paths.filter((path) =>
    readFileSync(join(cwd, path), "utf8").includes("frame-scripts"),
  );
  expect(unlocking).toEqual([]);
});

describe("the script that loads the page again", () => {
  it("stands before everything that can fail to come, in a file whose name never changes", async () => {
    const page = await buildPage();
    const [first] = /<(script|link)[^>]*>/.exec(page) ?? [];
    expect(first).toBe('<script src="/load-again.js">');
  });

  it("ships as a script that a browser reads, without types", async () => {
    const built = await buildMadeUpApp({ plugins: [addLoadAgain()] });
    const code = built.get("load-again.js") ?? "";
    expect(code).toContain("location.reload()");
    expect(() => new Script(code)).not.toThrow();
  });
});

describe("the start note", () => {
  it("tells in both languages, before any script, that the app did not open and what to do", async () => {
    const page = await buildPage();
    const [, app] = /<div id="app">(.*)<\/div>/s.exec(page) ?? [];
    expect(app).toMatch(/^<div class="start-note"><p lang="en">[^<]+ <a href="">[^<]+<\/a><\/p>/);
    expect(app).toMatch(/<p lang="bg">[^<]*[а-я][^<]* <a href="">[^<]+<\/a><\/p><\/div>$/is);
  });

  it("stops the build when the page has no place for it", async () => {
    const page = '<!doctype html><html><head></head><body><div id="App"></div></body></html>';
    await expect(buildPage({ "index.html": page })).rejects.toThrow(
      "Write it in app/index.html exactly like this.",
    );
  });
});

describe("a failure that is written into a page", () => {
  it("shows a text as it is written, whatever signs it holds", () => {
    const { sentence, nextStep } = errorWordKeys("APP_NOT_STARTED");
    const texts = { [sentence]: "Here & <now>.", [nextStep]: "Try <b>again</b>." };
    expect(writeFailure("APP_NOT_STARTED", () => texts).markup).toContain(
      '<p lang="en">Here &amp; &lt;now&gt;. <a href="">Try &lt;b&gt;again&lt;/b&gt;.</a></p>',
    );
  });

  it("names the word file that lacks a text", () => {
    expect(() => writeFailure("PAGE_NOT_KEPT", () => ({}))).toThrow(
      /shell\/layers\/words\/en\.json has no "error\.PAGE_NOT_KEPT\.sentence"\. Add it/,
    );
  });
});
