// Dropping in a browser. By itself a browser opens what is dropped, and the app is gone or lies behind another tab. So this
// listens for as long as the page lives, whether or not anybody receives.
import { readDrop } from "./read-drop.ts";
import type { Receivers } from "./receivers.ts";

/** The fields for a date or a time. A reader can write in them, but they take no text that is dropped. */
const WITHOUT_TEXT = "[type=date], [type=month], [type=week], [type=time], [type=datetime-local]";

/**
 * Tells whether the drop belongs to a text field under the pointer: a dragged word, or the address of a link, is then
 * written into it, as everywhere else. What a field does not take is never left to it, because the browser would open it: a
 * file over any field, and a link over one for a date.
 */
function isForField({ target, dataTransfer }: DragEvent): boolean {
  const types = dataTransfer?.types ?? [];
  if (types.includes("Files") || !types.includes("text/plain")) return false;
  return target instanceof Element && target.matches(`:read-write:not(${WITHOUT_TEXT})`);
}

/** Takes every drop on the window away from the browser and gives it to the newest receiver. */
export function takeDrops({ isAnyone, setHover, deliver }: Receivers): void {
  // In the capture phase, the first there is: nothing on a screen, such as an open sheet, can hold an event back.
  const listen = (type: "dragenter" | "dragover" | "drop", act: (event: DragEvent) => void) => {
    window.addEventListener(type, act, { capture: true });
  };
  /** Returns whether the drop is ours, and then keeps it from the browser. */
  const claim = (event: DragEvent): boolean => {
    if (isForField(event)) return false;
    event.preventDefault();
    // "none" shows the reader that nothing can be dropped here; the browser then sends no drop at all. Never "move": the
    // place that it came from could then delete the original. So of what may not be copied nobody hears a drop either.
    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = isAnyone() ? "copy" : "none";
    return true;
  };

  // Every element on the way is entered and left. The next one is entered before the last one is left, so only who leaves
  // the element entered last has left the window.
  let entered: EventTarget | null = null;
  const leave = ({ target }: Event): void => {
    if (target === entered) setHover(false);
  };
  listen("dragenter", (event) => {
    entered = event.target;
    // Heard on the element and not on the window, which hears nothing of one that a screen has replaced meanwhile. An
    // element that is entered again keeps its one listener, because the same function counts once.
    entered?.addEventListener("dragleave", leave);
    setHover(claim(event));
  });
  // It hovers here too, because the window may not hear that something was entered: the pages of a book keep it to themselves
  // when the pointer goes from the text to the margin.
  listen("dragover", (event) => {
    setHover(claim(event));
  });
  listen("drop", (event) => {
    const isOurs = claim(event); // first: a receiver that throws must not give the drop back to the browser
    setHover(false);
    if (isOurs && event.dataTransfer !== null) deliver(readDrop(event.dataTransfer));
  });
}
