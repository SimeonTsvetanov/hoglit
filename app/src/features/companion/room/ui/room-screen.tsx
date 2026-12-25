// The screen of the room: the scene, the name of the hedgehog, the words of what is near, and the way out.
import type { Outfit } from "@app/core/companion";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Screen, useFrame } from "../../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import type { ReadingRecords } from "@app/core/metrics";
import { useGiftName } from "../../gift-names.ts";
import { useCompanion } from "../../use-companion.ts";
import { useRoomWords } from "../../use-later-texts.ts";
import { companionWords, roomWords } from "../../words.ts";
import type { KeptThings } from "../arrangement.ts";
import { viewRoom } from "../camera.ts";
import { gatherFacts } from "../room-facts.ts";
import { ArrangePanel } from "./arrange-panel.tsx";
import { useDescribe } from "./describe.tsx";
import { nearestPlace } from "./place-buttons.tsx";
import { usePlaceName } from "./place-names.ts";
import { RoomHead } from "./room-head.tsx";
import { RoomPanel } from "./room-panel.tsx";
import { Scene } from "./scene.tsx";
import { Sky } from "./sky.tsx";
import { type Gifts, useGifts } from "./use-gifts.ts";
import { useRoomLight } from "./use-room-light.ts";
import { useRoomSizes } from "./use-room-sizes.ts";
import { useTouches } from "./use-touches.ts";
import { useWays } from "./use-ways.ts";
import "./room.css";

/** Shows the room of the hedgehog once its texts are there. */
export function RoomScreen({ context }: PartProps): ReactNode {
  return useRoomWords() && <OpenRoom context={context} />;
}

/** Waits until it is known what is in the room. */
function OpenRoom({ context }: PartProps): ReactNode {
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
  const { name, records, goal, things, openedFinds, outfit } = view;
  return (
    <Room
      context={context}
      name={name ?? say("screen.title")}
      records={records}
      goal={goal}
      things={things}
      openedFinds={openedFinds}
      outfit={outfit}
    />
  );
}

interface RoomProps extends PartProps {
  readonly name: string;
  readonly records: ReadingRecords;
  /** Minutes a day. */
  readonly goal: number;
  readonly things: KeptThings;
  readonly openedFinds: number;
  readonly outfit: Outfit;
}

function Room({ context, name, records, goal, things, openedFinds, outfit }: RoomProps): ReactNode {
  const say = useWords(roomWords);
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const { sizes, refs } = useRoomSizes();
  const [pets, setPets] = useState(0);
  const time = useRoomLight();
  const ways = useWays();
  const { near, touch, bringNear, putBack, putBackFirst, putBackBeside } = useTouches(ways);
  const facts = gatherFacts(records, goal, openedFinds, outfit);
  const { level } = facts.growth;
  const gifts = useGifts({ context, level, things, near, bringNear });
  const { describe, nameOf } = useDescribe({ facts, time, ways, gifts });
  const view = sizes && viewRoom(sizes, near);
  const pet = {
    label: say("room.pet"),
    count: pets,
    onPet: () => {
      setPets(pets + 1);
    },
  };
  return (
    <section
      ref={refs.page}
      className="room"
      aria-labelledby="room-name"
      onKeyDown={putBackFirst}
      onClick={(event) => {
        if (gifts.hand !== undefined) nearestPlace(event.currentTarget, event)?.click();
        else putBackBeside(event);
      }}
    >
      {view && <Sky light={time.light} />}
      <RoomHead
        name={name}
        level={level}
        today={facts.day}
        isHidden={near !== undefined}
        refs={{ name: refs.name, first }}
        onLeave={close}
      />
      {view && <Scene {...{ view, near, facts, time, gifts, nameOf, pet }} onTouch={touch} />}
      <p className="room-told" role="status">
        {pets > 0 && near === undefined && say("room.pet.likes")}
        {near === "arrange" && <WhatWasPut gifts={gifts} />}
      </p>
      {near === "arrange" && <ArrangePanel gifts={gifts} panel={refs.panel} onBack={putBack} />}
      {near !== undefined && near !== "arrange" && (
        <RoomPanel words={describe(near)} panel={refs.panel} onBack={putBack}>
          {near === "gift" && gifts.failure && <FailureNote failure={gifts.failure} />}
        </RoomPanel>
      )}
    </section>
  );
}

/** Tells a screen reader what the eye sees: the thing, and where it is now. */
function WhatWasPut({ gifts: { hand, lastPut } }: { readonly gifts: Gifts }): ReactNode {
  const say = useWords(roomWords);
  const sayGift = useGiftName();
  const sayPlace = usePlaceName();
  if (hand !== undefined || lastPut === undefined) return null;
  const { code, place } = lastPut;
  const where = place === undefined ? say("arrange.chest") : sayPlace(place);
  return fillText(say("place.holds"), { place: where, thing: sayGift(code) });
}
