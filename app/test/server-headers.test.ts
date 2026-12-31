// The headers of the live app. They are what a page cannot order by itself, so nothing else would notice a lost one.
import { describe, expect, it } from "vitest";
import { addSecurityPolicy } from "../build/security-policy.ts";
import { HEADER_RULES, headersOf, rulesFor, writeHeadersText } from "../build/server-headers.ts";
import { buildMadeUpApp } from "./build-app.ts";

/** What only a header can say; the page ignores it. */
const ONLY_IN_A_HEADER = ["frame-ancestors 'none'"];
const ASSET = "/assets/index-BPCxlaEz.css";

/** Returns the policy that stands in the page as it ships. */
async function readPolicyOfPage(): Promise<string> {
  const built = await buildMadeUpApp({ plugins: [addSecurityPolicy()] });
  const [, policy = ""] =
    /Content-Security-Policy" content="([^"]*)"/.exec(built.get("index.html") ?? "") ?? [];
  return policy.replaceAll("&#39;", "'");
}

describe("headersOf", () => {
  it.each(["/", "/privacy/", "/service-worker.js", ASSET])(
    "sends the policy of the page, and one word more for its workers, %s",
    async (address) => {
      const policy = headersOf(address)["Content-Security-Policy"]?.split("; ") ?? [];
      const ofPage = (await readPolicyOfPage()).split("; ");
      expect(ofPage).toContain("script-src 'self'");
      const forWorkers = ofPage.map((order) =>
        order === "script-src 'self'" ? "script-src 'self' 'wasm-unsafe-eval'" : order,
      );
      expect(policy).toEqual([...forWorkers, ...ONLY_IN_A_HEADER]);
    },
  );

  it.each([
    ["X-Content-Type-Options", "nosniff"],
    ["Referrer-Policy", "no-referrer"],
    ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()"],
    ["Cross-Origin-Opener-Policy", "same-origin"],
    ["Strict-Transport-Security", "max-age=31536000"],
  ])("sends %s with every file", (name, value) => {
    for (const address of ["/", "/privacy/", "/service-worker.js", ASSET]) {
      expect(headersOf(address)[name], address).toBe(value);
    }
  });

  // Goes at the launch, together with UNTIL_THE_LAUNCH in server-headers.ts.
  it("asks search engines not to list the app until the launch", () => {
    for (const address of ["/", "/privacy/", "/service-worker.js", ASSET]) {
      expect(headersOf(address)["X-Robots-Tag"], address).toBe("noindex");
    }
  });

  it.each([
    ["/", "no-cache, no-transform"],
    ["/index.html", "no-cache, no-transform"],
    ["/privacy/", "no-cache, no-transform"],
    ["/privacy/bg/", "no-cache, no-transform"],
    [ASSET, "public, max-age=31536000, immutable"],
    ["/service-worker.js", "public, max-age=0, must-revalidate"],
    ["/manifest.webmanifest", "public, max-age=0, must-revalidate"],
  ])("says how long a browser may keep %s", (address, caching) => {
    expect(headersOf(address)["Cache-Control"]).toBe(caching);
  });
});

describe("writeHeadersText", () => {
  it("writes each rule as Cloudflare reads it: the pattern, then one indented line per header", () => {
    const blocks = writeHeadersText().split("\n\n");
    expect(blocks).toHaveLength(HEADER_RULES.length);
    expect(blocks[0]).toMatch(
      /^\/\*\n {2}Content-Security-Policy: default-src 'none'; [^\n]+\n {2}X-/,
    );
    expect(blocks[1]).toBe("/\n  Cache-Control: no-cache, no-transform");
  });

  it("stays within what Cloudflare reads: 2,000 signs a line, one * and only at the end", () => {
    for (const line of writeHeadersText().split("\n")) expect(line.length).toBeLessThan(2000);
    for (const { pattern } of HEADER_RULES) expect(pattern).toMatch(/^\/[^*]*\*?$/);
  });

  it("names no header twice for one address, because Cloudflare would join the two values", () => {
    for (const address of ["/", "/index.html", "/privacy/", "/service-worker.js", ASSET]) {
      const names = rulesFor(address).flatMap(({ headers }) => Object.keys(headers));
      expect(names, address).toEqual([...new Set(names)]);
    }
  });
});
