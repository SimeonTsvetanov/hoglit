// How a component learns the pages of the window.
import type { ModuleContext } from "@app/core/contracts";
import { windowPort } from "@app/platform/window";
import { useSyncExternalStore } from "react";
import { divideIntoPages, type Pages } from "./pages.ts";

/**
 * Returns the pages of the window. The component draws again when they change.
 *
 * Only `shell.layers` asks: a feature never learns how many pages there are, so every screen works on every device.
 *
 * @param context - The context of `shell.panes`.
 *
 * @example
 * const pages = usePages(context.contextOf("shell.panes"));
 */
export function usePages(context: ModuleContext): Pages {
  const { subscribe, current } = context.bodyOf(windowPort);
  return divideIntoPages(useSyncExternalStore(subscribe, current));
}
