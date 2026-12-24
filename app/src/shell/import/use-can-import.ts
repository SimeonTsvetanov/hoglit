// Whether the app can take a book at all.
import { opensOf, useRunningModules } from "../registry/index.ts";

/**
 * Tells whether any engine that is on can open a file. Without one, a screen offers no way to add a book. The component
 * draws again when a switch moves.
 */
export function useCanImport(): boolean {
  return useRunningModules().some((module) => opensOf(module) !== undefined);
}

/** Tells in the same way whether an engine that is on opens texts. */
export function useCanOpenTexts(): boolean {
  return useRunningModules().some((module) => {
    const opens = opensOf(module);
    return opens !== undefined && opens.medium === undefined;
  });
}
