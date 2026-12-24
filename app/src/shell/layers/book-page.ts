// Where a book opens in the window. For the cover that grows into it, before the book itself is there.

/** A place in the window, in CSS pixels. */
interface Place {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Returns the page on which a cover opens: the whole of one page, and of two the right one, with the spine between them. */
export function bookPage(): Place {
  const pages = document.querySelector<HTMLElement>(".layers-pages");
  const { left, top, width, height } = (pages ?? document.documentElement).getBoundingClientRect();
  if (pages?.dataset["pages"] !== "2") return { left, top, width, height };
  return { left: left + width / 2, top, width: width / 2, height };
}
