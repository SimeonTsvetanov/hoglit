// Which rows the menu has. A pure function, so that its rules are tested without a screen.
import { MENU_PLACES } from "@app/core/contracts";
import type { AppModule } from "../registry/index.ts";
import { isScreenName, type ScreenName } from "./feature.ts";
import { findScreen } from "./screen-list.ts";

/** A row of the menu, and the module that it belongs to. */
export interface MenuItem {
  readonly of: AppModule;
  /** The key of its text, in the word files of its module. */
  readonly label: string;
  readonly opens: ScreenName;
}

/**
 * Lists the rows of the given modules in the order of `MENU_PLACES`: each manifest names the place of its own. A row without
 * a screen behind it is left out.
 */
export function listMenu(modules: readonly AppModule[]): readonly MenuItem[] {
  return MENU_PLACES.flatMap((place) =>
    modules.flatMap((of) => {
      // Only the manifest of a feature has this field.
      const row = "menu" in of ? of.menu : undefined;
      if (row?.place !== place || !isScreenName(row.opens)) return [];
      const { label, opens } = row;
      return findScreen(opens, modules) === undefined ? [] : [{ of, label, opens }];
    }),
  );
}
