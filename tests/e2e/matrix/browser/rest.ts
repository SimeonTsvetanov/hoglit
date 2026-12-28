// The check "rest": while nobody does anything, nothing moves and nothing is drawn, so the battery lasts.
import { nameOf } from "./drawn.ts";
import { wait } from "./waiting.ts";
import { withStyle } from "./with-style.ts";

/** Twelve pictures of a usual display: a loop shows itself many times over. */
const WATCHED_FOR = 200;

/** Two things that the browser moves are none of ours: the line that blinks in a field, a scroll bar that fades out. */
const NOT_OURS = "* { caret-color: transparent !important; scrollbar-width: none !important }";

/**
 * How long scenery may move after it appears, in milliseconds. The sea around the ship is alive while a reader looks at it for the
 * first time, and then lies still (docs/DECISIONS.md, 2026-12-28).
 */
const SCENERY_ENDS_WITHIN = 60_000;

/** Finds a loop that asks for frames, every animation that still runs, and any other change of the whole window. */
export async function findMovement(): Promise<readonly string[]> {
  endScenery();
  const { frames, hasChanged } = await watch();
  const loop =
    `Something asks for ${String(frames)} frames in ${String(WATCHED_FOR)} ms at rest. ` +
    `Move things with startMovement of shell.motion: it stops asking when they are still.`;
  const known = [...(frames > 0 ? [loop] : []), ...listRunning().map(describe)];
  if (known.length > 0 || !hasChanged) return known;
  return [
    `The window changes while nobody does anything. ` +
      `Look for a timer that moves or writes something, or an <animate> in a drawing, and let it end.`,
  ];
}

/** Goes to the end of what an element marked with `data-scenery` moves. What never ends, or later than allowed, goes on and is found. */
function endScenery(): void {
  for (const animation of listRunning()) {
    const { effect } = animation;
    const isScenery =
      effect instanceof KeyframeEffect && effect.target?.closest("[data-scenery]") != null;
    if (isScenery && Number(effect.getComputedTiming().endTime) <= SCENERY_ENDS_WITHIN) {
      animation.finish();
    }
  }
}

/** What went on in the window for a moment. */
interface Watched {
  readonly frames: number;
  readonly hasChanged: boolean;
}

/**
 * Compares two pictures of the window and counts the frames between them. One style holds over both: when it goes, the
 * browser draws a round edge anew with other pixels, and the check would find the change that it made itself.
 */
function watch(): Promise<Watched> {
  return withStyle(NOT_OURS, async () => {
    const before = await window.takePngOfWindow();
    const frames = await countFrames();
    return { frames, hasChanged: before !== (await window.takePngOfWindow()) };
  });
}

async function countFrames(): Promise<number> {
  const ask = window.requestAnimationFrame.bind(window);
  let frames = 0;
  window.requestAnimationFrame = (draw) => {
    frames += 1;
    return ask(draw);
  };
  await wait(WATCHED_FOR);
  window.requestAnimationFrame = ask;
  return frames;
}

/** An animation on another timeline follows the finger that scrolls, so it is still at rest. */
function listRunning(): readonly Animation[] {
  return document
    .getAnimations()
    .filter(({ playState, timeline }) => playState === "running" && timeline === document.timeline);
}

function describe({ effect }: Animation): string {
  const target = effect instanceof KeyframeEffect ? effect.target : null;
  return (
    `An animation of ${target === null ? "the page" : nameOf(target)} still runs. ` +
    `Let it end within a second, or start it only while something happens.`
  );
}
