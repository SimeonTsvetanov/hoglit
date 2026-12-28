// Waiting inside the page: for a time, for an answer, for the end of a movement.

/** Waits for the given time. */
export function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Says whether something becomes true within a second, the longest that a screen may take to answer a key. */
export async function becomesTrue(isTrue: () => boolean): Promise<boolean> {
  for (let turn = 0; turn < 50; turn += 1) {
    if (isTrue()) return true;
    await wait(20);
  }
  return false;
}

/** The longest movement that a check waits for, in milliseconds. One that takes longer is for the check "rest" to name. */
const LONGEST_MOVEMENT = 1_000;

/** The water of a screen, the boat on it, and in the room the hedgehog and the lights on what can be tapped (feature.companion). */
const CALM_IN_THE_END = [
  "water-sway",
  "water-band-sways",
  "companion-rock",
  "room-breathe",
  "room-light-breathes",
  "room-light-goes-out",
];

/**
 * The water of a screen (shell/look/ui/water.css) sways for some seconds when the screen opens or is touched, and then rests.
 * Every check would have to wait for that, so it is led to its end. One without an end throws here.
 */
function calmWater(): void {
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSAnimation && CALM_IN_THE_END.includes(animation.animationName)) {
      animation.finish();
    }
  }
}

/** Waits until every short movement has come to its end: a sheet that slides in, a button that lifts. */
export async function settle(): Promise<void> {
  calmWater();
  const ending = document.getAnimations().filter(({ playState, currentTime, effect }) => {
    const left = Number(effect?.getComputedTiming().endTime) - Number(currentTime);
    // A paused one never ends, and one that hangs on scrolling counts no time.
    return playState === "running" && left <= LONGEST_MOVEMENT;
  });
  await Promise.allSettled(ending.map(({ finished }) => finished));
}
