// A page that can be hidden and shown, for tests in Node.

/** What a test does with the page. */
export interface MadeUpPage {
  /** To be put in the place of the browser's `document` with `vi.stubGlobal`. */
  readonly document: unknown;
  readonly hide: () => void;
  readonly show: () => void;
}

/** Creates a page, in view unless told otherwise. */
export function createMadeUpPage(state: "visible" | "hidden" = "visible"): MadeUpPage {
  const page = Object.assign(new EventTarget(), { visibilityState: state });
  const become = (next: typeof state) => () => {
    page.visibilityState = next;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  return { document: page, hide: become("hidden"), show: become("visible") };
}
