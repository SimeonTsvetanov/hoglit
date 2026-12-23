// The check "rest": while nobody does anything, nothing moves and nothing is drawn, so the battery lasts.
import { nameOf } from "./drawn.ts";
import { wait } from "./waiting.ts";
import { withStyle } from "./with-style.ts";

/** Twelve pictures of a usual display: a loop shows itself many times over. */
const WATCHED_FOR = 200;

/** Finds a loop that asks for frames, every animation that still runs, and any other change of the whole window. */
export async function findMovement(): Promise<readonly string[]> {
  const before = await takeStillPicture();
  const frames = await countFrames();
  const after = await takeStillPicture();
  const loop =
    `Something asks for ${String(frames)} frames in ${String(WATCHED_FOR)} ms at rest. ` +
    `Move things with startMovement of shell.motion: it stops asking when they are still.`;
  const known = [...(frames > 0 ? [loop] : []), ...listRunning().map(describe)];
  if (known.length > 0 || before === after) return known;
  return [
    `The window changes while nobody does anything. ` +
      `Look for a timer that moves or writes something, or an <animate> in a drawing, and let it end.`,
  ];
}

/** Two things that the browser moves are none of ours: the line that blinks in a field, a scroll bar that fades out. */
function takeStillPicture(): Promise<string> {
  return withStyle(
    "* { caret-color: transparent !important; scrollbar-width: none !important }",
    window.takePngOfWindow,
  );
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
