// Waits until a thing that was given a place is drawn there and the room stands still: the change is written down first, and the
// reader may still be on the way to the wall. Until then the thing is out of sight, because the hedgehog has it.
import { startMovement } from "../../../shell/motion/index.ts";
import type { Box } from "../room/places.ts";

/** So many frames in a row nothing may move, and no longer than this it waits. */
const STILL_FRAMES = 3;
const PATIENCE_MS = 2500;

/** A thing in its place. */
export interface InPlace {
  /** The place in the window. */
  readonly box: Box;
  /** Its drawings: what stands on the bookcase has one for each way in which the room is seen. */
  readonly things: readonly SVGElement[];
  /** Lets the thing be seen. */
  readonly show: () => void;
}

interface Wait {
  readonly room: Element;
  readonly code: string;
  readonly place: string;
  /** Ends the waiting. */
  readonly signal: AbortSignal;
}

/** Calls back once, without anything when the thing does not come. */
export function whenInPlace(
  { room, code, place, signal }: Wait,
  onFound: (there: InPlace | undefined) => void,
): Pick<InPlace, "show"> {
  const hidden = new Set<SVGElement>();
  const show = (): void => {
    for (const thing of hidden) thing.style.removeProperty("visibility");
  };
  let before = "";
  let still = 0;
  const stop = startMovement((waited) => {
    const things = [
      ...room.querySelectorAll<SVGElement>(`[data-put="${code}"][data-at="${place}"]`),
    ];
    for (const thing of things) {
      thing.style.visibility = "hidden";
      hidden.add(thing);
    }
    const box = boxOf(room, place);
    const now = box && things.length > 0 ? Object.values(box).join(" ") : "";
    still = now !== "" && now === before ? still + 1 : 0;
    before = now;
    if (box && still >= STILL_FRAMES) onFound({ box, things, show });
    else if (waited > PATIENCE_MS) onFound(undefined);
    else return "moving";
    return "still";
  });
  signal.addEventListener("abort", stop);
  return { show };
}

/** Where the place is in the window. While a wall faces the reader, that of the room behind it does not count. */
function boxOf(room: Element, place: string): Box | undefined {
  const [button] = [...room.querySelectorAll(`button[data-place="${place}"]`)].filter(
    (one) => one.closest("[inert]") === null || room.closest("[inert]") !== null,
  );
  if (button === undefined) return undefined;
  const { x, y, width, height } = button.getBoundingClientRect();
  return { x, y, width, height };
}
