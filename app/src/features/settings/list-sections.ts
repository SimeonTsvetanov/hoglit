// Which sections Settings has. A pure function, so that its rules are tested without a screen.
import type { LoadPart } from "@app/core/contracts";
import type { AppModule } from "../../shell/registry/index.ts";

/** A section and the module it belongs to: what `<Part>` needs to draw it. */
export interface SettingsSection {
  readonly of: AppModule;
  readonly load: LoadPart;
}

/**
 * Lists the sections of the given modules, in their order. A module without one leaves no gap.
 *
 * @example
 * listSections(useRunningModules()).map(({ of, load }) => <Part key={of.id} of={of} load={load} />);
 */
export function listSections(modules: readonly AppModule[]): readonly SettingsSection[] {
  return modules.flatMap((of) => {
    // Only the manifest of a feature has this field.
    const load = "settings" in of ? of.settings : undefined;
    return load === undefined ? [] : [{ of, load }];
  });
}
