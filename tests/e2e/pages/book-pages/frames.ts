// Watches how smoothly the window goes on while pages turn.

/** What the reader would see and feel of it. */
export interface Frames {
  /** The longest time between two pictures of the screen, in milliseconds. */
  readonly longestPause: number;
  readonly perSecond: number;
}

/** Counts the pictures of the screen while some work is done, and a moment longer, because work can come after the last turn. */
export async function watchFrames(work: () => Promise<void>): Promise<Frames> {
  const pauses: number[] = [];
  let last = await nextFrame();
  let isWatching = true;
  const watch = async (): Promise<void> => {
    while (isWatching) {
      const now = await nextFrame();
      pauses.push(now - last);
      last = now;
    }
  };
  const watching = watch();
  await work();
  await new Promise((resolve) => setTimeout(resolve, 200));
  isWatching = false;
  await watching;
  const total = pauses.reduce((sum, pause) => sum + pause, 0);
  return { longestPause: Math.max(...pauses), perSecond: (1_000 * pauses.length) / total };
}

/** Returns how long some work takes until its outcome is on the screen, in milliseconds. */
export async function timeToScreen(work: () => Promise<unknown>): Promise<number> {
  const begun = performance.now();
  await work();
  await nextFrame();
  await new Promise((resolve) => setTimeout(resolve)); // it comes after the painting
  return performance.now() - begun;
}

/** Waits for the next frame, and returns the clock and not the time of the frame, which hides a late one. */
function nextFrame(): Promise<number> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve(performance.now());
    });
  });
}

/** Counts how often the engine lays the piece out during some work. */
export async function countLayouts(work: () => Promise<unknown>): Promise<number> {
  const paginator = document.querySelector("foliate-paginator");
  const arrange = paginator?.arrange;
  if (!paginator || !arrange) throw new Error("No book is open.");
  let count = 0;
  paginator.arrange = () => {
    count += 1;
    return arrange();
  };
  await work();
  paginator.arrange = arrange;
  return count;
}
