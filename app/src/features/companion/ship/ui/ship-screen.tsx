// The screen of the ship: the cabin that is seen or the whole ship, the name of the hedgehog, the words of what is near, the way to the
// next cabin, and the way out.
import { type ReactNode, useEffect, useEffectEvent } from "react";
import { FailureNote, type PartProps, Screen, useFrame } from "../../../../shell/layers/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import type { CompanionView } from "../../companion-store.ts";
import { Hanging } from "../../hanging/hanging.tsx";
import { nearestPlace } from "../../room/ui/place-buttons.tsx";
import { RoomHead } from "../../room/ui/room-head.tsx";
import { Sky } from "../../room/ui/sky.tsx";
import { useCompanion } from "../../use-companion.ts";
import { useRoomWords, useShipWords } from "../../use-later-texts.ts";
import { companionWords } from "../../words.ts";
import { ArtAtHand } from "./art-at-hand.tsx";
import { Bites } from "./bites.tsx";
import { CabinBar, neighbourOf } from "./cabin-bar.tsx";
import { Catch } from "./catch.tsx";
import { Layers } from "./layers.tsx";
import { ShipPanels } from "./ship-panels.tsx";
import { type OnShip, useShip } from "./use-ship.ts";
import { useSwipe } from "./use-swipe.ts";
import { WhatIsTold } from "./what-is-told.tsx";
import "../../room/ui/room.css";
import "./ship.css";

/** What the ship gets. */
export interface ShipScreenProps extends PartProps {
  /** Called once everything stands in its place. */
  readonly onShown: () => void;
}

/** Shows the ship of the hedgehog once its texts are there. */
export function ShipScreen(props: ShipScreenProps): ReactNode {
  const [hasRoom, hasShip] = [useRoomWords(), useShipWords()];
  return hasRoom && hasShip && <OpenShip {...props} />;
}

/** Waits until it is known what is on board. */
function OpenShip({ context, onShown }: ShipScreenProps): ReactNode {
  const say = useWords(companionWords);
  const view = useCompanion(context);
  if (view.state === "reading") return null; // for a moment: a room that fills itself would look like a mistake
  if (view.state === "unreadable") {
    return (
      <Screen title={say("room.title")}>
        <FailureNote failure={view.failure} />
      </Screen>
    );
  }
  return <Ship context={context} onShown={onShown} known={view} />;
}

function useTellShown(isShown: boolean, onShown: () => void): void {
  const tell = useEffectEvent(onShown);
  useEffect(() => {
    if (isShown) tell();
  }, [isShown]);
}

interface ShipProps extends ShipScreenProps {
  /** All that is known of the hedgehog and of the reading. */
  readonly known: Extract<CompanionView, { readonly state: "read" }>;
}

function Ship({ context, onShown, known }: ShipProps): ReactNode {
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const ship = useShip(context, known);
  const { near, facts, gifts, sizes, refs, travel, time, touches } = ship;
  const isAboard = travel.at !== "ship";
  const isBare = near === undefined && ship.caught === undefined;
  useTellShown(sizes !== undefined, onShown);
  const swipe = useSwipe((side) => {
    const next = isBare ? neighbourOf(ship.neighbours, side) : undefined;
    if (next !== undefined) travel.go(next);
  });
  return (
    <section
      ref={refs.page}
      className="room"
      data-at={travel.at}
      aria-labelledby="room-name"
      onKeyDown={touches.putBackFirst}
      onClick={(event) => {
        if (gifts.hand !== undefined) nearestPlace(event.currentTarget, event)?.click();
        else touches.putBackBeside(event);
      }}
      {...swipe}
    >
      {sizes && <Sky light={time.light} />}
      <RoomHead
        name={ship.name}
        level={facts.growth.level}
        today={facts.day}
        isHidden={near !== undefined}
        refs={{ name: refs.name, first }}
        onLeave={close}
      />
      {sizes && <Layers ship={ship} sizes={sizes} />}
      <CabinBar
        neighbours={ship.neighbours}
        isHidden={!isAboard || !isBare}
        bar={refs.bar}
        onArrange={gifts.startArranging}
      >
        <Bites count={gifts.arrangement.inSea.length} onPull={ship.pull} />
      </CabinBar>
      <Hanging put={gifts.lastPut} facts={facts} />
      <WhatIsTold near={near} gifts={gifts} pets={ship.pets} />
      <ShipPanels ship={ship} known={known} context={context} />
      <Caught ship={ship} />
      <ArtAtHand cabins={ship.neighbours.cabins} placed={gifts.arrangement.placed} />
    </section>
  );
}

function Caught({ ship }: { readonly ship: OnShip }): ReactNode {
  const { caught, placeCaught, layDown, pullAll, gifts } = ship;
  const more = gifts.arrangement.inSea.length;
  return (
    caught && (
      <Catch code={caught} onPlace={placeCaught} onChest={layDown} more={more} onAll={pullAll} />
    )
  );
}
