// The screen of the room: the scene, the name of the hedgehog, the words of what is near, and the way out.
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Screen, useFrame } from "../../../../shell/layers/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import type { ReadingRecords } from "@app/core/metrics";
import { healthNow } from "../../health-now.ts";
import { useCompanion } from "../../use-companion.ts";
import { companionWords } from "../../words.ts";
import { viewRoom } from "../camera.ts";
import { gatherFacts } from "../room-facts.ts";
import { useDescribe } from "./describe.tsx";
import { RoomHead } from "./room-head.tsx";
import { RoomPanel } from "./room-panel.tsx";
import { Scene } from "./scene.tsx";
import { FrontWave, Sky } from "./sky.tsx";
import { useRoomLight } from "./use-room-light.ts";
import { useRoomSizes } from "./use-room-sizes.ts";
import { useTouches } from "./use-touches.ts";
import { useWays } from "./use-ways.ts";
import "./room.css";

/** Shows the room of the hedgehog once it is known what is in it. */
export function RoomScreen({ context }: PartProps): ReactNode {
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
  return <Room name={view.name ?? say("screen.title")} records={view.records} />;
}

interface RoomProps {
  readonly name: string;
  readonly records: ReadingRecords;
}

function Room({ name, records }: RoomProps): ReactNode {
  const say = useWords(companionWords);
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const { sizes, refs } = useRoomSizes();
  const [pets, setPets] = useState(0);
  const time = useRoomLight();
  const ways = useWays();
  const { near, touch, putBack, putBackFirst, putBackBeside } = useTouches(ways);
  const facts = gatherFacts(records);
  const { describe, nameOf } = useDescribe({ facts, time, ways });
  const view = sizes && viewRoom(sizes, near);
  return (
    <section
      ref={refs.page}
      className="room"
      aria-labelledby="room-name"
      onKeyDown={putBackFirst}
      onClick={putBackBeside}
    >
      {view && <Sky light={time.light} room={view.room} />}
      <RoomHead
        name={name}
        level={facts.growth.level}
        health={healthNow(records)}
        isHidden={near !== undefined}
        refs={{ name: refs.name, first }}
        onLeave={close}
      />
      {view && (
        <Scene
          view={view}
          facts={facts}
          time={time}
          nameOf={nameOf}
          onTouch={touch}
          pet={{
            label: say("room.pet"),
            count: pets,
            onPet: () => {
              setPets(pets + 1);
            },
          }}
        />
      )}
      {view && near === undefined && <FrontWave light={time.light} room={view.room} />}
      <p className="room-told" role="status">
        {pets > 0 && near === undefined && say("room.pet.likes")}
      </p>
      {near !== undefined && (
        <RoomPanel words={describe(near)} panel={refs.panel} onBack={putBack} />
      )}
    </section>
  );
}
