// How a component learns the pages of the window.
import type { ModuleContext } from "@app/core/contracts";
import { windowPort } from "@app/platform/window";
import { useSyncExternalStore } from "react";
import { divideIntoPages, isDivided, isParted, type Pages } from "./pages.ts";

/** The pages, and what lies between them. */
interface PagesInWindow {
  readonly pages: Pages;
  /** Whether a hinge or a crease parts them. */
  readonly hasHinge: boolean;
  /** Whether a part of the window between the pages, or beside the only one, shows nothing: a hinge that has a width. */
  readonly isDivided: boolean;
}

/**
 * Returns the pages of the window. The component draws again when they change.
 *
 * Only `shell.layers` asks: a feature never learns how many pages there are, so every screen works on every device.
 *
 * @param context - The context of `shell.panes`.
 *
 * @example
 * const { pages } = usePages(context.contextOf("shell.panes"));
 */
export function usePages(context: ModuleContext): PagesInWindow {
  const { subscribe, current } = context.bodyOf(windowPort);
  const shape = useSyncExternalStore(subscribe, current);
  const pages = divideIntoPages(shape);
  return { pages, hasHinge: isParted(shape, pages), isDivided: isDivided(shape) };
}
