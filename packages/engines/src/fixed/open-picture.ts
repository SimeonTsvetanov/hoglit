// The second door of engine.fixed, imported as "@app/engines/fixed/picture": one picture alone, which the hands make larger and move as
// they do the pages of a comic. Whoever imports it gets nothing of the pages themselves.
import type { Picture, TurnWay } from "@app/core/contracts";
import { followHands } from "./hands.ts";
import type { Movable } from "./stage.ts";
import { fitInto, type Frame, keepInside, type Size, type View, zoomAt } from "./zoom.ts";

/** What is shown, and where. */
export interface PictureOptions {
  /** An element of our page with a size of its own. All of it can be touched, and seen whole the picture keeps out of its padding. */
  readonly host: HTMLElement;
  readonly picture: Picture;
  /** What a screen reader says of it. */
  readonly description: string;
  /** What shines through a picture that is drawn on nothing: the paper of a book. */
  readonly paperColour: string;
  /** Hears of a tap on the room around the picture. */
  readonly onBeside: () => void;
  /** How long a movement takes, in milliseconds. 0 for a reader who wants none. */
  readonly slideMs: () => number;
}

/** A picture that is shown. */
export interface ShownPicture {
  /** Takes it out of the host, with all that listens. */
  readonly close: () => void;
}

/** So many times as large as it is a small picture is shown at first. More than that, and only its dots would be seen. */
const MOST_AT_FIRST = 3;
/** Once a picture has rested so long, it is drawn anew in the size in which it is seen. */
const RESTS_MS = 180;
/** What one press of a key does: so many times larger, and so many pixels further. */
const KEY_ZOOM = 1.5;
const KEY_STEP = 80;

/**
 * Shows a picture as large as the host has room for it. Two fingers, two taps, the wheel with Ctrl, and the keys + and − make it
 * larger; one finger, the wheel and the arrows move it then.
 *
 * @returns `undefined` when the browser cannot draw it: then the host stays empty.
 */
export async function openPicture(options: PictureOptions): Promise<ShownPicture | undefined> {
  const { host, picture, onBeside } = options;
  const address = URL.createObjectURL(new Blob([picture.bytes], { type: picture.mediaType }));
  const { element, image } = buildElements(options);
  image.src = address;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(address);
    return undefined;
  }
  host.append(element);
  const stage = createStand(element, image, options.slideMs);
  // "The middle" everywhere: there the second of two taps is waited for.
  followHands({ stage, onTap: () => undefined, isMiddle: () => true, hasBeside: () => false });
  // By its place and not by its target: a finger that is held by the whole element taps on that.
  element.addEventListener("click", ({ clientX: x, clientY: y }) => {
    const { left, right, top, bottom } = image.getBoundingClientRect();
    if (x < left || x > right || y < top || y > bottom) onBeside();
  });
  const stopKeys = followKeys(stage);
  const watcher = new ResizeObserver(stage.stand);
  watcher.observe(element);
  return {
    close: () => {
      watcher.disconnect();
      stopKeys();
      stage.close();
      element.remove();
      URL.revokeObjectURL(address);
    },
  };
}

function buildElements({ description, paperColour }: PictureOptions): {
  readonly element: HTMLElement;
  readonly image: HTMLImageElement;
} {
  const element = document.createElement("div");
  Object.assign(element.style, {
    ...{ position: "absolute", inset: "0", overflow: "hidden" },
    ...{ touchAction: "none", userSelect: "none", webkitUserSelect: "none" },
  });
  const image = document.createElement("img");
  image.alt = description;
  image.draggable = false; // or a mouse would take the file along instead of moving the picture
  Object.assign(image.style, {
    ...{ position: "absolute", inset: "0", margin: "auto", maxWidth: "none" },
    ...{ background: paperColour, webkitTouchCallout: "none" },
  });
  element.append(image);
  return { element, image };
}

/** The picture as the hands move it. */
interface Stand extends Movable {
  /** Fits it into the element, whose size is new, and shows all of it. */
  readonly stand: () => void;
  readonly close: () => void;
}

const WHOLE: View = { scale: 1, x: 0, y: 0 };

function createStand(element: HTMLElement, image: HTMLImageElement, slideMs: () => number): Stand {
  let view = WHOLE;
  let frame: Frame = { window: { width: 0, height: 0 }, pages: { width: 0, height: 0 } };
  let resting: ReturnType<typeof setTimeout> | undefined;
  const look: Movable["look"] = (next, isSmooth = false) => {
    const before = image.style.transform || "none";
    view = next;
    const { x, y, scale } = view;
    image.style.transform = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
    if (isSmooth && slideMs() > 0) {
      const frames = [{ transform: before }, { transform: image.style.transform }];
      image.animate(frames, { duration: slideMs(), easing: "ease-out" });
    }
    // While it moves the browser only stretches what it has drawn. Afterwards it draws the picture sharp.
    image.style.willChange = "transform";
    clearTimeout(resting);
    resting = setTimeout(() => {
      image.style.willChange = "";
    }, RESTS_MS);
  };
  const stand = (): void => {
    const window = roomIn(element.parentElement ?? element);
    const pages = sizeAtFirst(window, image);
    frame = { window, pages };
    image.style.width = `${String(pages.width)}px`;
    image.style.height = `${String(pages.height)}px`;
    look(WHOLE);
  };
  stand();
  return {
    ...{ element, look, stand },
    frame: () => frame,
    view: () => view,
    rest: () => WHOLE,
    // One picture has none beside it, to which a finger could turn.
    drag: () => undefined,
    settle: () => undefined,
    sideOf: (way: TurnWay) => (way === "forward" ? 1 : -1),
    close: () => {
      clearTimeout(resting);
    },
  };
}

/** Returns how much room an element has inside of its padding. */
function roomIn(host: HTMLElement): Size {
  const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(host);
  return {
    width: host.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
    height: host.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom),
  };
}

/** Returns how large a picture stands in a window when all of it is seen. */
function sizeAtFirst(window: Size, { naturalWidth, naturalHeight }: HTMLImageElement): Size {
  const whole = fitInto(window, { width: naturalWidth, height: naturalHeight });
  if (naturalWidth === 0) return whole; // a drawing of lines may have no size of its own, and is sharp in any
  const by = Math.min(1, (naturalWidth * MOST_AT_FIRST) / whole.width);
  return { width: whole.width * by, height: whole.height * by };
}

/** Where a key moves the picture: an arrow to the right shows more of its right side. */
const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [KEY_STEP, 0],
  ArrowRight: [-KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

const ZOOMS: Readonly<Record<string, number>> = {
  "+": KEY_ZOOM,
  "=": KEY_ZOOM, // the same key without Shift
  "-": 1 / KEY_ZOOM,
};

/** Follows the keys, wherever the focus is: nothing else in the window can use them meanwhile. Returns what ends it. */
function followKeys(stage: Movable): () => void {
  const press = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // the browser has its own zoom
    const [by, arrow] = [ZOOMS[event.key], ARROWS[event.key]];
    const [frame, view] = [stage.frame(), stage.view()];
    if (by !== undefined) stage.look(zoomAt(frame, view, by, { x: 0, y: 0 }), true);
    if (arrow !== undefined) {
      stage.look(keepInside(frame, { ...view, x: view.x + arrow[0], y: view.y + arrow[1] }), true);
    }
    if (by !== undefined || arrow !== undefined) event.preventDefault();
  };
  document.addEventListener("keydown", press);
  return () => {
    document.removeEventListener("keydown", press);
  };
}
