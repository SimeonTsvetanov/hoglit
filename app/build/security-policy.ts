// The security policy of the app: what its page may run and load. The browser enforces it, so that a text from a book or a
// file, should it ever get into the page as code, still does nothing.
import type { Plugin } from "vite";

/**
 * Only our own files, and nothing written into the page: neither an inline script nor an inline `style`.
 *
 * What is not named falls under `default-src 'none'`. A port that talks to a server adds its address to `connect-src`.
 *
 * @remarks
 * Three things a page cannot order by itself; the server that hands it out has to send them as headers: who may show the
 * app in a frame (`frame-ancestors`), reports of what was refused, and rules for the service worker.
 */
export const SECURITY_POLICY: string = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/**
 * Writes the policy into the built page, before everything it has to govern: it does not reach what stands above it.
 *
 * Only into the built one. The development server itself works with inline scripts and styles.
 */
export function addSecurityPolicy(): Plugin {
  return {
    name: "security-policy",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: () => [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: SECURITY_POLICY },
          injectTo: "head-prepend",
        },
      ],
    },
  };
}
