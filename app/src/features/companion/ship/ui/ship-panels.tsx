// The words over the lower part of the page: those of the ship, of its story, or of what is near in a cabin.
import type { ModuleContext } from "@app/core/contracts";
import { earnedDays } from "@app/core/rewards";
import type { ReactNode } from "react";
import type { CompanionView } from "../../companion-store.ts";
import { useDescribe } from "../../room/ui/describe.tsx";
import { Panels } from "../../room/ui/panels.tsx";
import { CabinSteps } from "./cabin-bar.tsx";
import { useDescribeFixture } from "./describe-fixture.ts";
import { Paints } from "./paints.tsx";
import { ShipCard } from "./ship-card.tsx";
import { ShipStory } from "./ship-story.tsx";
import type { OnShip } from "./use-ship.ts";

interface ShipPanelsProps {
  readonly context: ModuleContext;
  readonly ship: OnShip;
  readonly known: Extract<CompanionView, { readonly state: "read" }>;
}

/** Draws the one that is needed now. */
export function ShipPanels({ context, ship, known }: ShipPanelsProps): ReactNode {
  const { facts, time, ways, gifts, near, touches, refs, travel, cabin, neighbours } = ship;
  const { describe } = useDescribe({ facts, time, ways, gifts });
  const describeFixture = useDescribeFixture({ facts, ship: ship.numbers, ways });
  if (travel.at === "ship") return <OfTheShip ship={ship} />;
  return (
    <Panels
      near={near}
      gifts={gifts}
      earned={earnedDays(known.records)}
      describe={describe}
      fixture={describeFixture(cabin)}
      whileArranging={
        <>
          <CabinSteps neighbours={neighbours} />
          {gifts.hand === undefined && (
            <Paints
              context={context}
              cabin={cabin}
              colours={known.colours.get(cabin)}
              medals={known.medals}
            />
          )}
        </>
      }
      panel={refs.panel}
      onBack={touches.putBack}
    />
  );
}

function OfTheShip({ ship }: Pick<ShipPanelsProps, "ship">): ReactNode {
  const { facts, tale, refs, travel, cabin, asked, ask } = ship;
  const { level } = facts.growth;
  if (tale !== undefined) {
    return (
      <ShipStory
        tale={tale}
        name={ship.name}
        level={level}
        onNext={ship.tellOn}
        panel={refs.panel}
      />
    );
  }
  return (
    <ShipCard
      level={level}
      steps={facts.finds.steps}
      asked={asked}
      onForget={() => {
        ask(undefined);
      }}
      onEnter={() => {
        travel.go(cabin);
      }}
      panel={refs.panel}
    />
  );
}
