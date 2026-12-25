// What the app and its service worker tell each other. It stands beside the composition roots, because both sides get it from
// outside: main.web.ts hands it to shell.layers, and app/build/offline.ts writes it into the worker, which imports nothing.
import type { VersionMessages } from "./shell/layers/index.ts";

/**
 * The words, by what they mean. Whoever hears another word does nothing.
 *
 * They are spoken between two releases: a window of the old one and the worker of the new one. Never change or reuse one,
 * or the button "Update" does nothing for every reader who still has the release before; a new meaning gets a new word.
 */
export const VERSION_MESSAGES = {
  /** A window to the worker that waits: the reader wants the new version. */
  useNewVersion: "use-new-version",
  /** The new worker to a window of an older version: load the page again. */
  loadAgain: "load-again",
  /**
   * A window to the worker that has begun to serve it, first in a list with the addresses of files that the page has asked for
   * without it: keep the later parts among them.
   */
  keepUsed: "keep-used",
  /** A window to the worker that serves it, at every start: keep the later parts that everybody needs. */
  keepForEverybody: "keep-for-everybody",
} as const satisfies VersionMessages;
