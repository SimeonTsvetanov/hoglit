// What other modules have to say on the shelf, above its buttons, such as that the app was updated.
import { type ReactNode, useState } from "react";
import { Part, useIsTop } from "../../../shell/layers/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";

/** Draws the note of every running module that has one. */
export function ShelfNews(): ReactNode {
  const isTop = useIsTop();
  const modules = useRunningModules();
  const [wasSeen, setWasSeen] = useState(isTop);
  if (isTop && !wasSeen) setWasSeen(true);
  if (!wasSeen) return null; // below the first run or a book nobody would read it, and its code can come later
  return modules.map((of) => {
    const load = "slots" in of ? of.slots["shelf.news"] : undefined;
    return load && <Part key={of.id} of={of} load={load} />;
  });
}
