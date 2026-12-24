// The hedgehog beside the title of the shelf. It belongs to another module, which a build can leave out.
import type { ReactNode } from "react";
import { Part, useHasScreen } from "../../../shell/layers/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";

/** Draws what the module of the hedgehog has for the shelf, once its code has come. Nothing while its screen is missing. */
export function CompanionCorner(): ReactNode {
  const hasScreen = useHasScreen("main.companion");
  const modules = useRunningModules();
  if (!hasScreen) return null;
  return modules.map((of) => {
    const load = "slots" in of ? of.slots["shelf.companion"] : undefined;
    return load && <Part key={of.id} of={of} load={load} />;
  });
}
