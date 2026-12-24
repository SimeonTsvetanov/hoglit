// The plugins that write into the page: the security policy, the start note and the script that loads the page again.
import { Script } from "node:vm";
import { errorWordKeys } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { addSecurityPolicy, SECURITY_POLICY } from "../build/security-policy.ts";
import { addLoadAgain } from "../build/load-again.ts";
import { addStartNote, writeStartNote } from "../build/start-note.ts";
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

  it("allows nothing it does not name, no other address and nothing written into the page", () => {
    expect(SECURITY_POLICY).toMatch(/^default-src 'none';/);
    expect(SECURITY_POLICY).not.toMatch(/unsafe|https?:|data:|blob:|\*/);
  });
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

  it("shows a text as it is written, whatever signs it holds", () => {
    const { sentence, nextStep } = errorWordKeys("APP_NOT_STARTED");
    const texts = { [sentence]: "Here & <now>.", [nextStep]: "Try <b>again</b>." };
    expect(writeStartNote(() => texts)).toContain(
      '<p lang="en">Here &amp; &lt;now>. <a href="">Try &lt;b>again&lt;/b>.</a></p>',
    );
  });

  it("names the word file that lacks a text", () => {
    expect(() => writeStartNote(() => ({}))).toThrow(
      /shell\/layers\/words\/en\.json has no "error\.APP_NOT_STARTED\.sentence"\. Add it/,
    );
  });

  it("stops the build when the page has no place for it", async () => {
    const page = '<!doctype html><html><head></head><body><div id="App"></div></body></html>';
    await expect(buildPage({ "index.html": page })).rejects.toThrow(
      "Write it in app/index.html exactly like this.",
    );
  });
});
