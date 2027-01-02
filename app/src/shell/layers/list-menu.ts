// Which rows the menu has. A pure function, so that its rules are tested without a screen.
import {
  type LoadPart,
  MENU_GROUPS,
  type MenuPlace,
  SETTINGS_PLACES,
  type SettingsPlace,
} from "@app/core/contracts";
import type { AppModule } from "../registry/index.ts";
import { isScreenName, type ScreenName } from "./feature.ts";
import { findScreen } from "./screen-list.ts";

/** A row of the menu, and the module that it belongs to. */
export interface MenuItem {
  readonly of: AppModule;
  readonly place: MenuPlace;
  /** The key of its text, in the word files of its module. */
  readonly label: string;
  readonly opens: ScreenName;
}

/**
 * Lists the rows of the given modules in the order of `MENU_GROUPS`: each manifest names the places of its own. A row without
 * a screen behind it is left out.
 */
export function listMenu(modules: readonly AppModule[]): readonly MenuItem[] {
  return MENU_GROUPS.flat().flatMap((place) =>
    modules.flatMap((of) => {
      // Only the manifest of a feature has this field.
      const rows = "menu" in of ? [of.menu].flat() : [];
      return rows.flatMap(({ place: own, label, opens }) =>
        own === place && isScreenName(opens) && findScreen(opens, modules) !== undefined
          ? [{ of, place, label, opens }]
          : [],
      );
    }),
  );
}

/** A setting that the menu shows too, and the module it belongs to: what `<Part>` needs to draw it. */
export interface MenuSetting {
  readonly of: AppModule;
  readonly place: SettingsPlace;
  readonly load: LoadPart;
}

/** Lists the settings that their manifests put into the menu too, in the order that they have in Settings. */
export function listMenuSettings(modules: readonly AppModule[]): readonly MenuSetting[] {
  return SETTINGS_PLACES.flatMap((place) =>
    modules.flatMap((of) => {
      const section = "settings" in of ? of.settings : undefined;
      if (section?.place !== place || section.isInMenu !== true) return [];
      return [{ of, place, load: section.load }];
    }),
  );
}
