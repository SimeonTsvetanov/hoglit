// What Cloudflare sends with every file of the website. The live check demands it, as it does for the app.
import type { HeaderRule } from "@app/app/server-headers";

/** Pictures and letters, which change seldom. Their names stay, so a browser may keep them for a day and no longer. */
const KEPT_FOR_A_DAY = ["/cabins/*", "/screens/*", "/fonts/*"];

/**
 * The rules. Every other file is asked for anew at each visit, and an unchanged one costs only the question: that is what
 * Cloudflare sends by itself.
 *
 * The pages carry no `no-transform`, unlike those of the app: with it Cloudflare sends them without compression, three times
 * as large. What its edge could write into them is kept out in other ways (docs/STACK.md, "Publishing the website").
 */
export const SITE_HEADER_RULES: readonly HeaderRule[] = [
  {
    pattern: "/*",
    headers: {
      // The page says the rest of the policy itself (scripts/public/head.ts). Only a header can keep it out of a frame.
      "Content-Security-Policy": "frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Cross-Origin-Opener-Policy": "same-origin",
      // For this address alone: `includeSubDomains` would also bind what else stands on the domain.
      "Strict-Transport-Security": "max-age=31536000",
    },
  },
  ...KEPT_FOR_A_DAY.map((pattern) => ({
    pattern,
    headers: { "Cache-Control": "public, max-age=86400" },
  })),
];
