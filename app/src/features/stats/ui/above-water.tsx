// The lower part of the screen: the hedgehog on the water, and the way to how it grows. Both belong to another module, which a
// build can leave out.
import type { ReactNode } from "react";
import { openScreen, Part, useHasScreen } from "../../../shell/layers/index.ts";
import { Button, Water } from "../../../shell/look/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { statsWords } from "../words.ts";

/** Draws the water, with whatever the module of the hedgehog has for it. */
export function AboveWater(): ReactNode {
  const say = useWords(statsWords);
  const hasGrowth = useHasScreen("main.growth");
  const modules = useRunningModules();
  return (
    <>
      <div className="stats-companion">
        {modules.map((of) => {
          const load = "slots" in of ? of.slots["stats.companion"] : undefined;
          return load && <Part key={of.id} of={of} load={load} />;
        })}
      </div>
      <Water isLow>
        {hasGrowth && (
          <Button
            onClick={() => {
              openScreen("main.growth");
            }}
          >
            {say("growth.open")}
          </Button>
        )}
      </Water>
    </>
  );
}
