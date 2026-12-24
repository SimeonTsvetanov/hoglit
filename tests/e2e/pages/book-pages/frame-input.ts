// What a browser does over the frame of a book, played or asked from the outside, so that a spec says the same in every
// browser: also in one that calls no listener of ours in there, and past the engine.

/**
 * Makes a frame deaf: from now on nothing that anybody listens for in it is ever heard, also not an event that we send
 * ourselves. So is every locked frame in a WebKit with its bug 218086. What the browser does by itself goes on.
 */
export function makeDeaf(frame: Document): void {
  const view = frame.defaultView;
  if (view === null) throw new Error("The frame is gone. Make it deaf on `load`.");
  view.EventTarget.prototype.addEventListener = () => undefined;
}

/** Tells whether a listener of ours is called in a frame. */
export function hearsUs(frame: Document): boolean {
  let isCalled = false;
  frame.body.addEventListener("asked-by-a-test", () => (isCalled = true));
  frame.body.dispatchEvent(new Event("asked-by-a-test"));
  return isCalled;
}

/** Returns what a finger touches at a point of the window: an element of the book, or one of our page that lies over it. */
export function touchedAt(frame: Document, x: number, y: number): Element {
  const box = frame.defaultView?.frameElement;
  if (!box) throw new Error("No chapter is shown.");
  const above = (box.getRootNode() as ShadowRoot).elementFromPoint(x, y); // because the paginator keeps the frame in one
  const { left, top } = box.getBoundingClientRect();
  const touched = above === box ? frame.elementFromPoint(x - left, y - top) : above;
  if (touched === null) throw new Error(`There is nothing at ${String(x)}, ${String(y)}.`);
  return touched;
}

/** Returns the box in which the engine moves the frame. The browser and a screen reader can move it past the engine. */
function movingBoxOf(frame: Document): HTMLElement {
  const box = frame.defaultView?.frameElement?.parentElement?.parentElement;
  if (!box) throw new Error("No chapter is shown.");
  return box;
}

/** Moves the pages past the engine, as a screen reader does. */
export function movePages(frame: Document, count: number): void {
  const box = movingBoxOf(frame);
  box.scrollLeft += box.clientWidth * count;
}

/** Returns how many pages lie before what is shown. Not a whole number while the pages stand between two. */
export function countPagesMoved(frame: Document): number {
  const { scrollLeft, clientWidth } = movingBoxOf(frame);
  return scrollLeft / clientWidth;
}
