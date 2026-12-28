// What the app begins with: the rolled-up hedgehog in the page itself (app/index.html, start-scene.css). It covers the app while that is
// drawn for the first time. Then either somebody takes it and goes on from there, as the hedgehog does that greets the reader, or it
// fades.
import { isStill } from "../look/index.ts";

const ID = "start";
const FADE_MS = 220;

/**
 * So long after the first drawing somebody may still take it. A slow phone needs it to draw the shelf, and shows that whole then. Who knows
 * that nobody will come ends it at once.
 */
const PATIENCE_MS = 3500;

/** The scene in the hands of whoever goes on with it. */
export interface StartScene {
  /**
   * The rolled-up hedgehog. It rocks until another movement takes it over, and that one has to end the rocking first (`cancel` of
   * what `getAnimations` lists): beside the rocking the browser would run neither by itself, see `fade`.
   */
  readonly ball: HTMLElement;
  /** Fades what covers the app. Whoever has taken the scene has to call it; it fades once, however often it is called. */
  readonly leave: () => void;
}

/** Finds it, as long as it covers the app and nobody has it. */
function findStart(): HTMLElement | undefined {
  const scene = document.getElementById(ID);
  return scene !== null && getComputedStyle(scene).visibility === "visible" ? scene : undefined;
}

/** Tells whether it still covers the app, for whoever can be there sooner then. */
export const isStartOn = (): boolean => findStart() !== undefined;

/** Takes it. `undefined`: it is over, another has it, or this page has none. */
export function takeStart(): StartScene | undefined {
  const scene = findStart();
  const ball = scene?.querySelector<HTMLElement>(".start-ball");
  if (!scene || !ball) return undefined;
  scene.removeAttribute("id");
  let isLeaving = false;
  return {
    ball,
    leave: () => {
      if (isLeaving) return;
      isLeaving = true;
      fade(scene);
    },
  };
}

/** Ends it, because nobody will go on with it here. Nothing happens when somebody has it. */
export function endStart(): void {
  const scene = findStart();
  if (scene === undefined) return;
  scene.removeAttribute("id");
  fade(scene);
}

/** Ends it soon when nobody comes to take it. Called once, at the first drawing of the app. */
export function endStartInTime(): void {
  setTimeout(endStart, PATIENCE_MS);
}

/**
 * Called once for a scene. The browser fades it by itself, beside the work of the page, which is busy with the start of the app just
 * then; a second fade beside the first would be a second animation of its `opacity`, and then it would draw the scene anew in
 * every frame, in step with that work (one animation for each element and property: docs/DECISIONS.md, 2026-12-28).
 */
function fade(scene: HTMLElement): void {
  if (isStill()) {
    scene.remove();
    return;
  }
  scene.style.pointerEvents = "none"; // what lies below it can be used from now on
  scene.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: "forwards" }).onfinish = () => {
    scene.remove();
  };
}
