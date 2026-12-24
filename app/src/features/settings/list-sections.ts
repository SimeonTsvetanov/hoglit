// Which sections Settings has. A pure function, so that its rules are tested without a screen.
import { type LoadPart, SETTINGS_PLACES } from "@app/core/contracts";
import type { AppModule } from "../../shell/registry/index.ts";

/** A section and the module it belongs to: what `<Part>` needs to draw it. */
export interface SettingsSection {
  readonly of: AppModule;
  readonly load: LoadPart;
}

/**
 * Lists the sections of the given modules in the order of {@link SETTINGS_PLACES}: each manifest names the place of its own.
 * Two in one place stand as their modules do. A module without a section leaves no gap.
 *
 * @example
 * listSections(useRunningModules()).map(({ of, load }) => <Part key={of.id} of={of} load={load} />);
 */
export function listSections(modules: readonly AppModule[]): readonly SettingsSection[] {
  return SETTINGS_PLACES.flatMap((place) =>
    modules.flatMap((of) => {
      // Only the manifest of a feature has this field.
      const section = "settings" in of ? of.settings : undefined;
      return section?.place === place ? [{ of, load: section.load }] : [];
    }),
  );
}
