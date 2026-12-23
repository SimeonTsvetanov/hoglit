// A foldable that the test plays, for a browser that knows none. Firefox and WebKit have neither Viewport Segments
// nor Device Posture, so the test puts into the page what such a browser would offer there. The app then reads a
// hinge and a posture as it does in Chromium, and what it draws around them is drawn by the browser under test.
//
// Styles are out of reach: a media query for segments in a style file finds nothing here. The app has none, because
// `platform.window` alone asks for the hinge. A script that asks in a way nobody has taught this file gets an error, and so
// does its test, because the browser would answer "no" without a word.

/** The two answers that a foldable changes. */
export interface FoldableAnswers {
  /** What `viewport.segments` lists: the parts of the window, or the whole of it when nothing divides it. */
  readonly segments: readonly Required<DOMRectInit>[];
  /** What `navigator.devicePosture.type` says. */
  readonly posture: "continuous" | "folded";
}

declare global {
  interface Window {
    /** Left by `playFoldable`: changes the answers, and tells who listens. */
    changeFoldable?: (answers: FoldableAnswers) => void;
  }
}

/**
 * Lets a page answer as on a foldable, before any script of its own runs. Playwright sends this function into the
 * browser as text, so it uses nothing from outside itself.
 *
 * It also takes the place of the real answers of Chromium: ../pages/window/played-foldable.spec.ts compares the two there.
 */
export function playFoldable(answers: FoldableAnswers): void {
  let now = answers;
  /** One look for each query that the page has asked: is its answer another one than before? */
  const lookAgain: (() => void)[] = [];

  const askForSegments = (media: string, axis: "x" | "y", wanted: number) => {
    const isMatch = () => new Set(now.segments.map((segment) => segment[axis])).size === wanted;
    const list = Object.assign(new EventTarget(), { media, matches: isMatch() });
    lookAgain.push(() => {
      if (list.matches === isMatch()) return;
      list.matches = isMatch();
      list.dispatchEvent(new Event("change"));
    });
    return list;
  };

  const askBrowser = window.matchMedia.bind(window);
  const matchMedia = (query: string) => {
    const [, axis, wanted] =
      /^\((horizontal|vertical)-viewport-segments: ?(\d)\)$/.exec(query) ?? [];
    if (axis !== undefined) {
      return askForSegments(query, axis === "horizontal" ? "x" : "y", Number(wanted));
    }
    if (/viewport-segments|device-posture/i.test(query)) {
      throw new Error(
        `The played foldable cannot answer "${query}". Ask for the number of segments alone, as in ` +
          "(horizontal-viewport-segments: 2), or teach playFoldable this question.",
      );
    }
    return askBrowser(query);
  };
  const viewport = {
    get segments() {
      return now.segments.map(({ x, y, width, height }) => new DOMRect(x, y, width, height));
    },
  };
  const devicePosture = Object.assign(new EventTarget(), { type: now.posture });
  const configurable = true; // so that a test can take it away again
  Object.defineProperty(window, "matchMedia", { configurable, value: matchMedia });
  Object.defineProperty(window, "viewport", { configurable, value: viewport });
  Object.defineProperty(Navigator.prototype, "devicePosture", {
    configurable,
    value: devicePosture,
  });

  window.changeFoldable = (next) => {
    const isOtherPosture = next.posture !== now.posture;
    now = next;
    for (const look of lookAgain) look();
    if (!isOtherPosture) return;
    devicePosture.type = next.posture;
    devicePosture.dispatchEvent(new Event("change"));
  };
}

/** Changes the answers of the page that is open. Sent into the browser like the function above. */
export function changeFoldable(answers: FoldableAnswers): void {
  if (window.changeFoldable === undefined) {
    throw new Error(
      "This page opened before it had a window, so in this browser it cannot learn of a hinge any more. " +
        "Call setWindow before page.goto.",
    );
  }
  window.changeFoldable(answers);
}
