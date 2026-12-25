// The hedgehog beside the title of the shelf and on top of the menu. It belongs to another module, which a build can leave out.
import type { ReactNode } from "react";
import { Part, useHasScreen, useHasLeftHome } from "../../../shell/layers/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";

interface CompanionCornerProps {
  readonly slot: "shelf.companion" | "menu.companion";
}

/** Draws what the module of the hedgehog has for a place, once its code has come. Nothing while its screen is missing. */
export function CompanionCorner({ slot }: CompanionCornerProps): ReactNode {
  const hasScreen = useHasScreen("companion.home");
  const modules = useRunningModules();
  const isBeside = useHasLeftHome(); // the left page has it, as large as it can be
  if (!hasScreen || isBeside) return null;
  return (
    <div className="library-companion">
      {modules.map((of) => {
        const load = "slots" in of ? of.slots[slot] : undefined;
        return load && <Part key={of.id} of={of} load={load} />;
      })}
    </div>
  );
}
