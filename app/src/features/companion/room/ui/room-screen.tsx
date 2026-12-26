// The screen of the room: the scene, the name of the hedgehog, the words of what is near, and the way out.
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";
import { FailureNote, type PartProps, Screen, useFrame } from "../../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { useThingName } from "../../thing-names.ts";
import type { CompanionView } from "../../companion-store.ts";
import { Hanging } from "../../hanging/hanging.tsx";
import { useCompanion } from "../../use-companion.ts";
import { useRoomWords } from "../../use-later-texts.ts";
import { companionWords, roomWords } from "../../words.ts";
import { viewRoom } from "../camera.ts";
import { gatherFacts } from "../room-facts.ts";
import { earnedDays } from "@app/core/rewards";
import { spotIn } from "../near-place.ts";
import { useDescribe } from "./describe.tsx";
import { nearestPlace } from "./place-buttons.tsx";
import { usePlaceName } from "./place-names.ts";
import { Panels } from "./panels.tsx";
import { RoomHead } from "./room-head.tsx";
import { Scene } from "./scene.tsx";
import { Sky } from "./sky.tsx";
import { type Gifts, useGifts } from "./use-gifts.ts";
import { useRoomLight } from "./use-room-light.ts";
import { useRoomSizes } from "./use-room-sizes.ts";
import { useTouches } from "./use-touches.ts";
import { useWays } from "./use-ways.ts";
import "./room.css";

/** What the room gets. */
export interface RoomScreenProps extends PartProps {
  /** Called once everything stands in its place. */
  readonly onShown: () => void;
}

/** Shows the room of the hedgehog once its texts are there. */
export function RoomScreen(props: RoomScreenProps): ReactNode {
  return useRoomWords() && <OpenRoom {...props} />;
}

/** Waits until it is known what is in the room. */
function OpenRoom({ context, onShown }: RoomScreenProps): ReactNode {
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
  return <Room context={context} onShown={onShown} known={view} />;
}

function useTellShown(isShown: boolean, onShown: () => void): void {
  const tell = useEffectEvent(onShown);
  useEffect(() => {
    if (isShown) tell();
  }, [isShown]);
}

interface RoomProps extends RoomScreenProps {
  /** All that is known of the hedgehog and of the reading. */
  readonly known: Extract<CompanionView, { readonly state: "read" }>;
}

function Room({ context, onShown, known }: RoomProps): ReactNode {
  const say = useWords(roomWords);
  const sayHedgehog = useWords(companionWords);
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const { sizes, refs } = useRoomSizes();
  const [pets, setPets] = useState(0);
  const time = useRoomLight();
  const ways = useWays();
  const { near, touch, bringNear, putBack, putBackFirst, putBackBeside } = useTouches(ways);
  const facts = gatherFacts(known.records, known.goal, known.openedFinds, known.outfit);
  const { level } = facts.growth;
  const { things, medals } = known;
  const gifts = useGifts({ context, level, things, medals, near, bringNear });
  const { describe, nameOf } = useDescribe({ facts, time, ways, gifts });
  const view = sizes && viewRoom(sizes, near);
  useTellShown(view !== undefined, onShown);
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
        name={known.name ?? sayHedgehog("screen.title")}
        level={level}
        today={facts.day}
        isHidden={near !== undefined}
        refs={{ name: refs.name, first }}
        onLeave={close}
      />
      {view && <Scene {...{ view, near, facts, time, gifts, nameOf, pet }} onTouch={touch} />}
      <Hanging put={gifts.lastPut} facts={facts} />
      <p className="room-told" role="status">
        {pets > 0 && near === undefined && say("room.pet.likes")}
        {(near === "arrange" || spotIn(near)) && <WhatWasPut gifts={gifts} />}
      </p>
      <Panels
        near={near}
        gifts={gifts}
        earned={earnedDays(known.records)}
        describe={describe}
        panel={refs.panel}
        onBack={putBack}
      />
    </section>
  );
}

/** Tells a screen reader what the eye sees: the thing, and where it is now. */
function WhatWasPut({ gifts: { hand, lastPut } }: { readonly gifts: Gifts }): ReactNode {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const sayPlace = usePlaceName();
  if (hand !== undefined || lastPut === undefined) return null;
  const { code, place } = lastPut;
  const where = place === undefined ? say("arrange.chest") : sayPlace(place);
  return fillText(say("place.holds"), { place: where, thing: sayThing(code) });
}
