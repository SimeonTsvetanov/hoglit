// What the reader does with his hands, handed from the frame to the app. The frame is a page of its own: a tap or a key in it
// is not heard outside, and it may run no script, so we listen in it from here.
import type { PagesOptions } from "@app/core/contracts";

/** Where the reader's hands are, and who wants to know. */
interface InputPath extends Pick<PagesOptions<HTMLElement>, "host" | "onTap"> {
  /** The element around the frame: a tap on the margin beside the text lands on it. */
  readonly paginator: HTMLElement;
}

/** What answers a tap, Enter and Space by itself, so that they are not meant for the reading screen. */
const ANSWERS_ITSELF = "summary";

/**
 * Tells the app of each tap and key, for as long as the paginator is there.
 *
 * @returns A function that listens in the frame too, once it is there.
 */
export function passOnInput({ paginator, host, onTap }: InputPath): (frame: Document) => void {
  const tellTap = (x: number): void => {
    const { left, width } = host.getBoundingClientRect();
    onTap(Math.min(1, Math.max(0, (x - left) / width)));
  };
  paginator.addEventListener("click", ({ clientX }) => {
    tellTap(clientX);
  });
  return (frame) => {
    frame.addEventListener("click", ({ clientX, target }) => {
      if (answersItself(target) || hasSelection(frame)) return;
      // The frame is as wide as all pages together and moves under the window, so its own left edge is far outside.
      const frameLeft = frame.defaultView?.frameElement?.getBoundingClientRect().left ?? 0;
      tellTap(frameLeft + clientX);
    });
    frame.addEventListener("keydown", (event) => {
      if ((event.key === "Enter" || event.key === " ") && answersItself(event.target)) return;
      // A copy, because an event cannot move to another page. Whoever takes the key there with `preventDefault` keeps it from
      // the browser here too.
      const isTaken = !host.dispatchEvent(new KeyboardEvent(event.type, event));
      if (isTaken) event.preventDefault();
    });
  };
}

/** Tells whether a tap or a key landed on something of {@link ANSWERS_ITSELF}. */
function answersItself(target: EventTarget | null): boolean {
  // because both always land on an element. `instanceof` would say no: the frame has a window and classes of its own.
  return (target as Element).closest(ANSWERS_ITSELF) !== null;
}

/** Tells whether some text is selected: then the finger or the mouse has just finished doing that, and did not tap. */
function hasSelection(frame: Document): boolean {
  return frame.getSelection()?.type === "Range";
}
