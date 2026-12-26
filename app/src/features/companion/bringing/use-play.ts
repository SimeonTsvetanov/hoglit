// Plays a scene: with every frame it moves on, and says what is to be read below it.
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { isStill } from "../../../shell/look/index.ts";
import { startMovement } from "../../../shell/motion/index.ts";
import { stepsFor } from "./frame-steps.ts";
import { playFishing } from "./play-fishing.ts";
import { playRope } from "./play-rope.ts";
import type { Arrival } from "./rope-run.ts";
import type { Play, PlayedMoment } from "./scene-props.ts";
import type { Stage } from "./stage.ts";

/** For how many seconds the hedgehog shows the book. */
const HELD_FOR = 2.6;

/** The window leaves so many seconds after the book is there, however slowly the scene goes. A whole one needs about six. */
const LONGEST_END = 9;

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
    const { current: scenePlay } = play;
    if (scenePlay === undefined) return;
    const told = stepsFor(seconds).map((step) => scenePlay.move(step, arrival));
    const last = told.at(-1);
    if (last) tell(last);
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
      move(now - before);
      before = now;
      return "moving";
    });
  }, [scene, stage]);

  const { part, isThere } = arrival;
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    // With less motion the picture changes only when the file has made a step.
    if (isStill()) settle();
  }, [part]);
  useEffect(() => {
    if (!isThere) return;
    if (isStill()) settle();
    const waiting = setTimeout(end, (isStill() ? HELD_FOR : LONGEST_END) * 1000);
    return () => {
      clearTimeout(waiting);
    };
  }, [isThere]);
  return told;
}
