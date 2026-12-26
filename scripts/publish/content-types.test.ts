import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contentTypeOf, isPage, isSameType } from "./content-types.ts";

describe("contentTypeOf", () => {
  it.each([
    ["/index.html", "text/html; charset=utf-8"],
    ["/assets/a-B1.css", "text/css; charset=utf-8"],
    ["/assets/a-B1.js", "text/javascript; charset=utf-8"],
    ["/third-party-licenses.txt", "text/plain; charset=utf-8"],
    ["/manifest.webmanifest", "application/manifest+json"],
    ["/icon.svg", "image/svg+xml"],
    ["/icons/icon-192.png", "image/png"],
    ["/assets/sofia.woff2", "font/woff2"],
    ["/dictionaries/english.zip", "application/zip"],
    ["/assets/format-pdf-helpers-1.0.0/FoxitSerif.pfb", "application/x-font-type1"],
  ])("sends %s as %s", (path, type) => {
    expect(contentTypeOf(path)).toBe(type);
  });

  // Without this one nobody hears of a new kind of file before the publication stops (2026-12-26, the dictionary of 0.20).
  it("knows every file that lies beside the app", () => {
    const folder = fileURLToPath(new URL("../../app/public", import.meta.url));
    const files = globSync("**/*.*", { cwd: folder });
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(() => contentTypeOf(`/${file}`)).not.toThrow();
  });

  it.each(["/assets/engine.wasm", "/LICENSE"])("stops at %s and names it", (path) => {
    expect(() => contentTypeOf(path)).toThrow(`${path} has an ending that nobody gave a type`);
  });
});

it("isPage knows a page with and without its charset", () => {
  expect(isPage("text/html; charset=utf-8")).toBe(true);
  expect(isPage("text/html")).toBe(true);
  expect(isPage("text/css; charset=utf-8")).toBe(false);
});

describe("isSameType", () => {
  const expected = "text/css; charset=utf-8";

  it.each(["text/css; charset=utf-8", "text/css;charset=UTF-8", "text/css"])(
    "accepts %s",
    (type) => {
      expect(isSameType(type, expected)).toBe(true);
    },
  );

  it.each(["text/plain; charset=utf-8", "text/css; charset=windows-1251", "nothing"])(
    "refuses %s",
    (type) => {
      expect(isSameType(type, expected)).toBe(false);
    },
  );
});
