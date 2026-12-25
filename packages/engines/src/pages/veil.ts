// The veil: a transparent element of our page over the pages of a book, for a browser that calls no listener of ours in a locked
// frame, as Safari does (WebKit bug 218086). What touches it is heard by our page. A repaired browser gets none.

/**
 * The veil over the pages of one book. It cannot be seen, takes no focus and is hidden from a screen reader, so that the text
 * below is still read. Its limits: ADR 002, "Safari".
 */
export interface Veil {
  /** Where to listen for what touches it. */
  readonly element: HTMLElement;
  /** Returns what of the book can be seen at a point of the window, or nothing beside the text. */
  readonly findUnder: (x: number, y: number) => Element | null;
  /** Returns a point of the window as the frame counts it, or nothing beside the text. */
  readonly toFrame: (
    x: number,
    y: number,
  ) => { readonly x: number; readonly y: number } | undefined;
}

/** Asks whether a listener of ours is called in a frame, with an event that nobody else sends. */
export function isDeaf(frame: Document): boolean {
  let isCalled = false;
  const question = new Event("does-anybody-hear");
  frame.addEventListener(question.type, () => (isCalled = true), { once: true });
  frame.dispatchEvent(question);
  return !isCalled;
}

/** Lays the veil over a paginator, when the frame in it has loaded. It goes with the paginator. */
export function layVeil(frame: Document): Veil {
  const box = frame.defaultView?.frameElement;
  if (!box) throw new Error("The frame of the pages is gone. Lay its veil on `load`.");
  const root = box.getRootNode() as ShadowRoot; // because the paginator keeps its frame in one
  const element = document.createElement("div");
  element.ariaHidden = "true";
  // The paginator is the box around it, so it covers the margins too: a drag meets one element and not one after another.
  Object.assign(element.style, { position: "absolute", inset: "0" });
  element.style.setProperty("-webkit-tap-highlight-color", "transparent"); // Safari shows what a finger touches in grey
  // A mouse that is dragged from here to a text of the app would select that. `user-select: none` does not stop it in WebKit,
  // and to refuse `mousedown` would leave the focus in the book, where keys are lost.
  element.addEventListener("selectstart", (event) => {
    event.preventDefault();
  });
  root.append(element);
  const toFrame: Veil["toFrame"] = (x, y) => {
    // The frame is as wide as all pages together. What reaches beyond the text is cut off by the paginator, and a point there
    // must not find the text of another page.
    if (!root.elementsFromPoint(x, y).includes(box)) return undefined;
    const { left, top } = box.getBoundingClientRect();
    return { x: x - left, y: y - top };
  };
  return {
    element,
    toFrame,
    findUnder: (x, y) => {
      const point = toFrame(x, y);
      return point === undefined ? null : frame.elementFromPoint(point.x, point.y);
    },
  };
}
