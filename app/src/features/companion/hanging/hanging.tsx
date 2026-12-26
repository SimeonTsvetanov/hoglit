// Lets the hedgehog hang up whatever the reader has just given a place.
import { ageOf } from "@app/core/companion";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { isStill } from "../../../shell/look/index.ts";
import { type GiftPlace, spotOf } from "../room/gift-places.ts";
import type { ThingCode } from "../thing-codes.ts";
import type { RoomFacts } from "../room/room-facts.ts";
import { SparkShapes } from "../feasts/sparks.tsx";
import { Wings } from "../wings/wings.tsx";
import { HAMMER, HangingScene } from "./hanging-scene.tsx";
import { playHanging } from "./play-hanging.ts";

interface Put {
  readonly code: ThingCode;
  /** Nowhere when it went into the chest. */
  readonly place: GiftPlace | undefined;
}

interface HangingProps {
  readonly facts: RoomFacts;
  /** What was put somewhere last. Each time another object. */
  readonly put: Put | undefined;
}

/** Plays it once for each thing. With less motion the thing is simply there. */
export function Hanging({ put, facts }: HangingProps): ReactNode {
  const layer = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<Put>();
  const place = put?.place;
  const isPlaying = put !== undefined && place !== undefined && put !== done && !isStill();
  const play = useEffectEvent((): (() => void) | undefined => {
    const room = layer.current?.closest(".room");
    if (!isPlaying || layer.current === null || !room) return undefined;
    return playHanging({
      layer: layer.current,
      room,
      code: put.code,
      place,
      hangs: !spotOf(place).takes.includes("stands"),
      onEnd: () => {
        setDone(put);
      },
    });
  });
  useEffect(() => play(), [put, isPlaying]);
  return (
    <>
      <Wings>
        <use href={HAMMER} />
        <SparkShapes />
      </Wings>
      {isPlaying && (
        <HangingScene
          ref={layer}
          thing={put.code}
          age={ageOf(facts.growth.level)}
          mood={facts.day.mood}
          chosen={facts.clothes.chosen}
        />
      )}
    </>
  );
}
