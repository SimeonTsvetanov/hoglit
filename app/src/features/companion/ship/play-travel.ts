// The movement between the ship and its cabins: into a cabin the reader flies, and from one to the next the wall slides past. Only
// places, sizes and how much can be seen change, so that no phone loses a frame.

/** Into a cabin, out of it, to the next one, or to the one before. */
export type Way = "in" | "out" | "on" | "back";

/** From where to where, by the names of the layers. */
export interface Trip {
  readonly from: string;
  readonly to: string;
  readonly way: Way;
}

const FLY_MS = 720;
const SLIDE_MS = 560;
const GENTLY = "cubic-bezier(0.5, 0.05, 0.15, 1)";
/** How wide the post between two cabins is (ui/ship.css), in pixels. */
const POST = 28;

interface Layers {
  readonly page: HTMLElement;
  readonly from: HTMLElement;
  readonly to: HTMLElement;
}

/**
 * Plays it once.
 *
 * @param page - The element that holds both layers, each with its name in `data-layer`.
 * @param onEnd - Called when the next place is there. Not after the returned function was called.
 * @returns The function that ends it early.
 */
export function playTravel(page: HTMLElement, trip: Trip, onEnd: () => void): () => void {
  const layer = (name: string): HTMLElement | null =>
    page.querySelector<HTMLElement>(`[data-layer="${name}"]`);
  const [from, to] = [layer(trip.from), layer(trip.to)];
  if (from === null || to === null) {
    onEnd();
    return () => undefined;
  }
  const moves = movesOf({ page, from, to }, trip);
  const over = new AbortController();
  moves[0]?.addEventListener("finish", onEnd, { signal: over.signal });
  return () => {
    over.abort();
    for (const move of moves) move.cancel();
  };
}

function movesOf(layers: Layers, { from, to, way }: Trip): readonly Animation[] {
  if (way === "in") return fly(layers.page, layers.from, layers.to, to, "normal");
  if (way === "out") return fly(layers.page, layers.to, layers.from, from, "reverse");
  return slide(layers, way === "on" ? 1 : -1);
}

/** The camera flies into the window of a cabin, and the cabin opens around the reader. Backwards it is the way out. */
function fly(
  page: HTMLElement,
  ship: HTMLElement,
  cabin: HTMLElement,
  name: string,
  direction: "normal" | "reverse",
): readonly Animation[] {
  const { left, top, width, height } = page.getBoundingClientRect();
  const tile = ship.querySelector(`[data-cabin="${name}"]`)?.getBoundingClientRect();
  const x = tile ? tile.left - left + tile.width / 2 : width / 2;
  const y = tile ? tile.top - top + tile.height / 2 : height / 2;
  const larger = width / Math.max(1, tile?.width ?? width / 4);
  const timing: KeyframeAnimationOptions = { duration: FLY_MS, fill: "both", direction };
  const [dx, dy] = [width / 2 - x, height / 2 - y];
  ship.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  return [
    ship.animate(
      [
        { transform: "none", opacity: 1, easing: GENTLY },
        { opacity: 1, offset: 0.35 },
        { opacity: 0, offset: 0.75 },
        {
          transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${larger.toFixed(3)})`,
          opacity: 0,
        },
      ],
      timing,
    ),
    cabin.animate(
      [
        {
          transform: `translate(${(-dx).toFixed(1)}px, ${(-dy).toFixed(1)}px) scale(${(1 / larger).toFixed(4)})`,
          opacity: 0,
          easing: GENTLY,
        },
        { opacity: 0, offset: 0.25 },
        { opacity: 1, offset: 0.65 },
        { transform: "none", opacity: 1 },
      ],
      timing,
    ),
  ];
}

/** The next cabin comes from its side, with the post between both. */
function slide({ page, from, to }: Layers, side: 1 | -1): readonly Animation[] {
  const far = (page.clientWidth + POST) * side;
  const timing: KeyframeAnimationOptions = { duration: SLIDE_MS, easing: GENTLY, fill: "both" };
  const at = (x: number): Keyframe => ({ transform: `translateX(${String(x)}px)` });
  to.dataset["side"] = side === 1 ? "start" : "end";
  return [from.animate([at(0), at(-far)], timing), to.animate([at(far), at(0)], timing)];
}
