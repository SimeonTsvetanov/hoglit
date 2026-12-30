// What is seen on the page: the whole ship or a cabin, and on the way from one to the other both.
import { ageOf, type CabinCode } from "@app/core/companion";
import type { ReactNode } from "react";
import { type RoomSizes, viewCabin, viewRoom } from "../../room/camera.ts";
import { useDescribe } from "../../room/ui/describe.tsx";
import { Scene } from "../../room/ui/scene.tsx";
import { useCut } from "../../room/ui/use-cut.ts";
import { useWords } from "../../../../shell/words/index.ts";
import { roomWords, shipWords } from "../../later-words.ts";
import { BOAT_WIDTH, placeShip } from "../ship-map.ts";
import { placeBy } from "../../room/ui/place-by.ts";
import { SHIP_COLOURS } from "../ship-colours.ts";
import { CabinScene } from "./cabin-scene.tsx";
import { isAwake } from "./describe-fixture.ts";
import { paintedBy } from "./paints.tsx";
import { tellingOf } from "./ship-story.tsx";
import { ShipView } from "./ship-view.tsx";
import type { OnShip } from "./use-ship.ts";
import type { Where } from "./use-travel.ts";

interface LayersProps {
  readonly ship: OnShip;
  readonly sizes: RoomSizes;
}

/** Draws them, the ship below. */
export function Layers({ ship, sizes }: LayersProps): ReactNode {
  const { at, from, hasMoved, page } = ship.travel;
  const seen = [at, ...(from === undefined ? [] : [from])];
  return (
    <div ref={page} className="ship-page" data-first={!hasMoved}>
      {seen
        .toSorted((one, other) => Number(other === "ship") - Number(one === "ship"))
        .map((name) => (
          <div
            key={name}
            ref={placeBy(SHIP_COLOURS)}
            className="ship-layer"
            data-layer={name}
            data-moves={from !== undefined}
            inert={from !== undefined || ship.caught !== undefined}
          >
            <div className="ship-layer-in">
              <Place name={name} ship={ship} sizes={sizes} />
            </div>
          </div>
        ))}
    </div>
  );
}

function Place({ name, ...rest }: LayersProps & { readonly name: Where }): ReactNode {
  if (name === "ship") return <WholeShip {...rest} />;
  return name === "home" ? <Home {...rest} /> : <Cabin cabin={name} {...rest} />;
}

function WholeShip({ ship, sizes }: LayersProps): ReactNode {
  const { facts, time, tale, travel, cabin, gifts } = ship;
  const { level } = facts.growth;
  const telling = tellingOf(tale, level);
  return (
    <ShipView
      placing={placeShip(sizes, telling === "boat" ? BOAT_WIDTH : undefined)}
      light={time.light}
      telling={telling}
      level={level}
      levelBefore={tale?.kind === "built" ? tale.levelBefore : level}
      figure={{ age: ageOf(level), mood: facts.day.mood, chosen: facts.clothes.chosen }}
      hedgehogIn={cabin}
      onEnter={travel.go}
      onAsk={ship.ask}
      asked={ship.asked}
      bites={tale === undefined ? gifts.arrangement.inSea[0] : undefined}
      onPull={ship.pull}
    />
  );
}

function usePet({ pets, pet }: OnShip) {
  const say = useWords(roomWords);
  return { label: say("room.pet"), count: pets, onPet: pet };
}

function Home({ ship, sizes }: LayersProps): ReactNode {
  const { near, facts, time, gifts, ways, touches } = ship;
  const { nameOf } = useDescribe({ facts, time, ways, gifts });
  const pet = usePet(ship);
  const view = viewRoom(sizes, near);
  const cut = useCut(sizes, view);
  return (
    <div ref={paintedBy(ship.colours.get("home"))} className="ship-painted">
      <Scene {...{ view, cut, near, facts, time, gifts, nameOf, pet }} onTouch={touches.touch} />
    </div>
  );
}

function Cabin({
  cabin,
  ship,
  sizes,
}: LayersProps & { readonly cabin: Exclude<CabinCode, "home"> }): ReactNode {
  const say = useWords(shipWords);
  const pet = usePet(ship);
  const { near, facts, numbers, time, gifts, touches } = ship;
  const view = viewCabin(sizes, near);
  const cut = useCut(sizes, view);
  const fixture = {
    label: say(`fixture.${cabin}`),
    isAwake: isAwake(cabin, { facts, ship: numbers }),
    onTouch: () => {
      touches.touch("fixture");
    },
  };
  return (
    <div ref={paintedBy(ship.colours.get(cabin))} className="ship-painted">
      <CabinScene
        {...{ cabin, view, cut, near, facts, time, gifts, pet, fixture }}
        months={numbers.months}
      />
    </div>
  );
}
