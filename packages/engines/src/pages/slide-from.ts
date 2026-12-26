// The one movement of a turn, for every renderer.

/** Quick at first, so that the new page can be read long before it stands still. */
const EASING = "cubic-bezier(0.22, 0.8, 0.3, 1)";

/** Lets pages that stand in their place already come there from `transform`. No layout is needed for it. */
export function slideFrom(pages: HTMLElement, transform: string, duration: number): Animation {
  return pages.animate([{ transform }, { transform: "none" }], { duration, easing: EASING });
}
