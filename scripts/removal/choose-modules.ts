// Which modules the removal test takes out, and which of them cannot go alone.
import type { ManifestOf, ModuleId } from "@app/core/contracts";
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** What this test asks of a manifest in `MODULES`. */
export type ListedModule = Pick<
  ManifestOf<"platform" | "engine" | "shell" | "feature">,
  "id" | "switchedOff"
> & {
  // Wider than in the manifests, where each layer names other needs and no two lists have one type.
  readonly needs: readonly ModuleId[];
};

/**
 * Returns the modules to remove, one at a time: every switchable one, or only those whose ids are asked for.
 *
 * @throws {@link ExpectedFailure} for an id that is not in the list or whose module cannot be switched off.
 */
export function chooseModules(
  ids: readonly string[],
  modules: readonly ListedModule[],
): readonly ListedModule[] {
  const switchable = modules.filter(isSwitchable);
  const wrong = ids.filter((asked) => !switchable.some(({ id }) => id === asked));
  if (wrong.length > 0) {
    const known = switchable.map(({ id }) => id).join(", ");
    throw new ExpectedFailure(
      `${wrong.join(", ")}: no module of MODULES that can be switched off. Choose from: ${known || "none yet"}. ` +
        "Without an id the command takes them all.",
    );
  }
  return ids.length === 0 ? switchable : switchable.filter(({ id }) => ids.includes(id));
}

/** How many modules one night takes out. Each needs four minutes at GitHub. */
const IN_ONE_NIGHT = 3;

/**
 * Returns the part of the modules whose turn it is: after a few nights each was taken out once.
 *
 * @param today - Any moment of this day.
 */
export function chooseTonight(
  modules: readonly ListedModule[],
  today: Date,
): readonly ListedModule[] {
  const nights = Math.max(1, Math.ceil(modules.length / IN_ONE_NIGHT));
  const night = Math.floor(today.getTime() / 86_400_000) % nights;
  return modules.slice(night * IN_ONE_NIGHT, (night + 1) * IN_ONE_NIGHT);
}

/** The modules that name one module in their `needs`. */
export interface NeededBy {
  /** They can be switched off too, so they would have to go first. */
  readonly switchable: readonly string[];
  /** Their `switchedOff` is "never", so the module they need could never be off: one of the two manifests is wrong. */
  readonly neverOff: readonly string[];
}

/**
 * Finds who needs a module. Such a module cannot be removed alone: the registry would refuse to start the app.
 *
 * @returns `undefined` when nobody does.
 */
export function findNeededBy(id: ModuleId, modules: readonly ListedModule[]): NeededBy | undefined {
  const users = modules.filter(({ needs }) => needs.includes(id));
  if (users.length === 0) return undefined;
  return {
    switchable: users.filter(isSwitchable).map((user) => user.id),
    neverOff: users.filter((user) => !isSwitchable(user)).map((user) => user.id),
  };
}

function isSwitchable({ switchedOff }: ListedModule): boolean {
  return switchedOff !== "never";
}
