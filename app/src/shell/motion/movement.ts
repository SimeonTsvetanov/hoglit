// The one frame loop of the app. It runs while something moves and asks for no frame otherwise, so an app at rest costs
// no battery.
import { isStill } from "../look/index.ts";

/** Draws the state after so many milliseconds and says whether it still moves. */
export type Movement = (elapsedMs: number) => "moving" | "still";

/** An object and not the bare function: the same movement can run twice, begun at two moments. */
interface Running {
  readonly movement: Movement;
  readonly startedAt: number;
}

const running = new Set<Running>();
/** The frame we have asked for, while something moves. */
let askedFrame: number | undefined;

function askForFrame(): void {
  askedFrame ??= requestAnimationFrame(drawFrame);
}

function drawFrame(now: number): void {
  askedFrame = undefined;
  // A copy: a movement that starts during this frame is drawn in the next one, when its own time has begun.
  for (const one of [...running]) {
    if (!running.has(one)) continue; // because one that was drawn just before it may have stopped it
    // A frame carries the time at which it was due. That can lie before the start of the movement.
    const elapsedMs = Math.max(0, now - one.startedAt);
    if (draw(one.movement, elapsedMs) === "still") running.delete(one);
  }
  if (running.size > 0) askForFrame();
}

/** Draws one movement. One that fails ends alone: everything else on the screen moves on. */
function draw(movement: Movement, elapsedMs: number): ReturnType<Movement> {
  try {
    return movement(elapsedMs);
  } catch (cause: unknown) {
    console.error(
      "A movement given to startMovement failed and was stopped. The cause follows; repair that movement.",
      cause,
    );
    return "still";
  }
}

/**
 * Runs a movement until it says that it is still.
 *
 * When nothing may move (`isStill` of `shell.look`), it is called once, at once, with `Infinity`: it then draws its end.
 * This is asked at the start only. A movement without an end, such as water, asks `isStill` itself from time to time and
 * answers `"still"` when nothing may move any more.
 *
 * @param movement - Computes the state from the time alone and not from the frame before: frames get lost on a slow
 * phone, and none come while the app is in the background.
 * @returns The function that stops it where it is. It does nothing once the movement is over. Whoever starts a movement
 * calls it when the screen closes.
 *
 * @example
 * // In a component. React calls the returned function when the screen closes.
 * useEffect(
 *   () =>
 *     startMovement((elapsedMs) => {
 *       const part = Math.min(elapsedMs / 300, 1); // Infinity gives 1 as well: the end
 *       boat.current?.style.setProperty("translate", `0 ${String(8 * (1 - part))}px`);
 *       return part === 1 ? "still" : "moving";
 *     }),
 *   [],
 * );
 */
export function startMovement(movement: Movement): () => void {
  if (isStill()) {
    draw(movement, Infinity);
    return () => undefined;
  }
  const one: Running = { movement, startedAt: performance.now() };
  running.add(one);
  askForFrame();
  return () => {
    running.delete(one);
    if (running.size > 0 || askedFrame === undefined) return;
    // The last one has stopped: the frame already asked for would draw nothing.
    cancelAnimationFrame(askedFrame);
    askedFrame = undefined;
  };
}
