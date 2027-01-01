// A button that leads somewhere: its arrow moves on when it is touched.
import { html, type Html } from "./html.ts";

/** Where it leads, and how it looks. */
interface Action {
  readonly address: string;
  readonly words: string;
  /** `quiet` stands beside a louder one, `light` stands in the night. */
  readonly kind?: "main" | "quiet" | "light";
}

/** Returns the link. */
export function renderAction({ address, words, kind = "main" }: Action): Html {
  return html`<a class="button button--${kind}" href="${address}"
    ><span>${words}</span
    ><svg class="button-arrow" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" /></svg
  ></a>`;
}
