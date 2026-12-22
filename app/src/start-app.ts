// What all composition roots share. A root only chooses the bodies, so this file imports none.
import type { Failure } from "@app/core/contracts";
import type { StoragePort } from "@app/platform/storage";
import type { Registry } from "./shell/registry/index.ts";

/** The body of every port. A root that leaves one out does not compile. */
export interface AppBodies {
  readonly storage: StoragePort;
}

/** A started app. */
export interface StartedApp {
  readonly registry: Registry;
  /** What could not be read. The first screen tells the reader. */
  readonly failures: readonly Failure[];
}

/**
 * Reads the personal switches, binds the bodies to their ports and starts the registry with `MODULES`.
 *
 * A personal switch that cannot be read counts as on and joins `failures`: it never stops anyone from reading a book.
 */
export const startApp: (bodies: AppBodies) => Promise<StartedApp> = () =>
  Promise.reject(new Error("T-11 builds this"));
