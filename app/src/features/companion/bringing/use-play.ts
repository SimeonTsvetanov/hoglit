// Plays a scene: with every frame it moves on, and says what is to be read below it.
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { isStill } from "../../../shell/look/index.ts";
import { startMovement } from "../../../shell/motion/index.ts";
import { whenDrawn } from "../wings/when-drawn.ts";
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

/** Calls it in every frame with the seconds since the one before, until the returned function is called. */
function moveOn(move: (seconds: number) => void): () => void {
  let before = 0;
  return startMovement((elapsedMs) => {
    const now = elapsedMs / 1000;
    move(now - before);
    before = now;
    return "moving";
  });
}

/**
 * Plays the scene as the book comes nearer, and returns what is to be said about it.
 *
 * @param onEnd - Called once, when the book was shown for long enough.
 * @param hurry - How many times faster it goes once all is there, for whoever waits for what comes behind it.
 */
export function usePlay(
  scene: RefObject<SVGSVGElement | null>,
  stage: Stage | undefined,
  arrival: Arrival,
  onEnd: () => void,
  hurry = 1,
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
    const told = stepsFor(seconds * (arrival.isThere ? hurry : 1)).map((step) =>
      scenePlay.move(step, arrival),
    );
    const last = told.at(-1);
    if (last) tell(last);
  });
  const settle = useEffectEvent(() => {
    if (play.current) tell({ ...play.current.settle(arrival), heldFor: undefined });
  });

  useEffect(() => {
    const { current: drawing } = scene;
    if (drawing === null || stage === undefined) return;
    const over = new AbortController();
    whenDrawn(drawing, over.signal, () => {
      drawing.toggleAttribute("data-drawn", true);
      play.current = stage.kind === "rope" ? playRope(drawing, stage) : playFishing(drawing, stage);
      if (isStill()) {
        settle();
        return;
      }
      over.signal.addEventListener("abort", moveOn(move));
    });
    return () => {
      over.abort();
    };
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
