// The security policy of the app: what its page may run and load. The browser enforces it, so that a text from a book or a
// file, should it ever get into the page as code, still does nothing.
import type { Plugin } from "vite";
import { SERVER } from "@app/platform/profile";
import { WEB_APP } from "../src/server.ts";

/**
 * Only our own files, and nothing written into the page: neither an inline script nor an inline `style`.
 *
 * Pictures may also come from memory, `blob:`: only a script of ours can put one there, and that is how a picture gets out of a
 * book and onto the page (`engine.pages`), and a cover out of the private folder and onto the shelf (`feature.library`).
 *
 * Sound comes from memory too: the player gives the browser the address of a piece of the stored file (`engine.player`). In the
 * Android app it also comes from an address of our own, behind which lies the folder of the reader.
 *
 * What is not named falls under `default-src 'none'`. A port that talks to a server adds its address to `connect-src`,
 * and what it sends to the privacy page, in the same commit.
 *
 * @remarks
 * A page cannot say who may show it in a frame (`frame-ancestors`), and its policy does not reach a worker. So the server
 * sends {@link WORKER_POLICY}, with that addition, as a header with every file: server-headers.ts.
 */
export const SECURITY_POLICY: string = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' blob:",
  "media-src 'self' blob:",
  // The profile of a reader who signs in (platform.profile), our voices, which the Android app fetches from the web app
  // (platform.voice), and the recordings that a reader takes from LibriVox, whose files lie on the many servers of archive.org
  // (feature.catalogues).
  `connect-src 'self' ${SERVER} ${WEB_APP} https://archive.org https://*.archive.org`,
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/**
 * What a worker may do besides: run a program in WebAssembly, as the one that makes the sound of our voices is (`engine.narrator`).
 * It is no way to run a text as a script. The page itself may not: it keeps {@link SECURITY_POLICY} as well.
 */
export const WORKER_POLICY: string = SECURITY_POLICY.replace(
  "script-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
);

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
