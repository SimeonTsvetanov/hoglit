// A cover that goes from one shelf to another before the eyes of the reader, so that they see where the book is now.
import { isStill } from "../../shell/look/index.ts";
import { coverOnShelf } from "./open-book.ts";

const FLIGHT_MS = 520;

/**
 * Changes something about a book and lets its cover fly to its new place. Without movement, or when the cover is on no shelf that
 * is drawn, only the change happens.
 *
 * @param change - Resolves when the shelf shows the new state.
 */
export async function flyCover<Answer>(
  bookId: string,
  change: () => Promise<Answer>,
): Promise<Answer> {
  const before = coverOnShelf(bookId);
  const from = before?.getBoundingClientRect();
  const copy = before?.cloneNode(true);
  const answer = await change();
  const after = coverOnShelf(bookId);
  const isSeen = from !== undefined && from.width > 0;
  if (!isSeen || after === null || after === before || isStill()) return answer;
  if (copy instanceof HTMLElement) fly(copy, from, after);
  return answer;
}

function fly(copy: HTMLElement, from: DOMRect, target: Element): void {
  const to = target.getBoundingClientRect();
  const box = document.createElement("div");
  box.className = "library-flying";
  box.ariaHidden = "true";
  box.append(copy);
  Object.assign(box.style, {
    left: `${String(from.left)}px`,
    top: `${String(from.top)}px`,
    width: `${String(from.width)}px`,
  });
  document.body.append(box);
  const [x, y] = [to.left - from.left, to.top - from.top];
  const flight = box.animate(
    [
      { transform: "none" },
      {
        transform: `translate(${String(x / 2)}px, ${String(y / 2 - 40)}px) scale(1.12) rotate(-5deg)`,
      },
      {
        transform: `translate(${String(x)}px, ${String(y)}px) scale(${String(to.width / from.width)})`,
      },
    ],
    { duration: FLIGHT_MS, easing: "ease-in-out" },
  );
  target.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT_MS });
  flight.onfinish = flight.oncancel = () => {
    box.remove();
  };
}
