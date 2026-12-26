// Plays a scene: with every frame it moves on, and says what is to be read below it.
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { isStill } from "../../../shell/look/index.ts";
import { startMovement } from "../../../shell/motion/index.ts";
import { playFishing } from "./play-fishing.ts";
import { playRope } from "./play-rope.ts";
import type { Arrival } from "./rope-run.ts";
import type { Play, PlayedMoment } from "./scene-props.ts";
import type { Stage } from "./stage.ts";

/** A frame can come late, and after a while in the background very late. The scene then goes on from where it was. */
const LONGEST_FRAME = 0.05;

/** For how many seconds the hedgehog shows the book. */
const HELD_FOR = 2.6;

/** What is said about the scene. */
export type Told = Pick<PlayedMoment, "moment" | "percent">;

const SILENT: Told = { moment: "waits", percent: 0 };

/**
 * Plays the scene as the book comes nearer, and returns what is to be said about it.
 *
 * @param onEnd - Called once, when the book was shown for long enough.
 */
export function usePlay(
  scene: RefObject<SVGSVGElement | null>,
  stage: Stage | undefined,
  arrival: Arrival,
  onEnd: () => void,
): Told {
  const [told, setTold] = useState(SILENT);
  const play = useRef<Play>(undefined);
  const tell = useEffectEvent(({ moment, percent, heldFor = 0 }: PlayedMoment) => {
    setTold((old) =>
      old.moment === moment && old.percent === percent ? old : { moment, percent },
    );
    if (heldFor > HELD_FOR) onEnd();
  });
  const move = useEffectEvent((seconds: number) => {
    if (play.current) tell(play.current.move(seconds, arrival));
  });
  const settle = useEffectEvent(() => {
    if (play.current) tell({ ...play.current.settle(arrival), heldFor: undefined });
  });

  useEffect(() => {
    if (scene.current === null || stage === undefined) return;
    play.current =
      stage.kind === "rope" ? playRope(scene.current, stage) : playFishing(scene.current, stage);
    if (isStill()) {
      settle();
      return;
    }
    let before = 0;
    return startMovement((elapsedMs) => {
      const now = elapsedMs / 1000;
      move(Math.min(LONGEST_FRAME, now - before));
      before = now;
      return "moving";
    });
  }, [scene, stage]);

  // With less motion the picture changes only when the file has made a step, and leaves by the clock.
  const { part, isThere } = arrival;
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    if (!isStill()) return;
    settle();
    if (!isThere) return;
    const waiting = setTimeout(end, HELD_FOR * 1000);
    return () => {
      clearTimeout(waiting);
    };
  }, [part, isThere]);
  return told;
}
