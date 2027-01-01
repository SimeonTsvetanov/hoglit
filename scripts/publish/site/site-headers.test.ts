import { expect, it } from "vitest";
import { headersOf, rulesFor } from "@app/app/server-headers";
import { SITE_HEADER_RULES } from "./site-headers.ts";

it("search engines may list the website, and nobody may show it in a frame", () => {
  const headers = headersOf("/", SITE_HEADER_RULES);
  expect(headers).not.toHaveProperty("X-Robots-Tag");
  expect(headers["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
});

it("lets Cloudflare compress the pages", () => {
  expect(headersOf("/bg/", SITE_HEADER_RULES)["Cache-Control"]).not.toContain("no-transform");
});

// Cloudflare joins a header that two rules name into one value with a comma.
it.each(["/", "/cabins/home.avif", "/screens/bg/shelf.avif", "/fonts/latin.woff2"])(
  "no two rules name the same header: %s",
  (address) => {
    const names = rulesFor(address, SITE_HEADER_RULES).flatMap(({ headers }) =>
      Object.keys(headers),
    );
    expect(new Set(names).size).toBe(names.length);
  },
);
