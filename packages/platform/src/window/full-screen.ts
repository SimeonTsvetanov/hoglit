// The whole screen in a browser of a phone or a tablet, always: the reader has nothing to choose. An app from the home screen of
// Android has it from the start (`display` in the web manifest). No page may take it by itself, so a tab gets it at the first touch.
//
// Chrome on Android takes the first Back for itself and leaves the whole screen with it, before any page goes back
// (`BackPressHandler.Type` of Chromium: FULLSCREEN stands above TAB_HISTORY). No page can prevent that, so the next touch brings it
// back.

/** How often a page without the whole screen looks whether it was touched: a finger notices no delay. */
const LOOK_EVERY_MS = 250;

/**
 * Takes the whole screen at the next touch, and again whenever it is lost. Called once, by the composition root. Does nothing on an
 * iPhone, which gives it to no page, and at a computer, where it would hide the other tabs and Escape has work of its own.
 */
export function keepFullScreen(): void {
  if (!document.fullscreenEnabled || !matchMedia("(pointer: coarse)").matches) return;
  const { wait, stop } = createTouchWait(ask);

  async function ask(): Promise<void> {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch (cause: unknown) {
      console.warn("The browser did not give the full screen:", cause);
      wait();
    }
  }

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) stop();
    else wait();
  });
  // Also true for an app from the home screen, which has it already.
  if (!matchMedia("(display-mode: fullscreen)").matches) wait();
}

/**
 * Waits for the next touch of the page. A browser gives the whole screen only then, and takes the touch for it. So whatever the
 * touch was meant for comes first: a button that opens the files of the phone needs it for itself, and then the next one is waited for.
 *
 * The text of a book is a document of its own, whose taps do not come here, so this asks the browser, which counts them all
 * (`navigator.userActivation`).
 */
function createTouchWait(onTouch: () => Promise<void>): {
  readonly wait: () => void;
  readonly stop: () => void;
} {
  let timer: number | undefined;
  let isOver = false;
  const look = (): void => {
    const { isActive } = navigator.userActivation;
    if (!isActive) isOver = true;
    if (!isOver || !isActive || document.hidden) return;
    stop();
    void onTouch();
  };
  const lookAgain = (): void => {
    window.clearInterval(timer);
    timer = window.setInterval(look, LOOK_EVERY_MS);
  };
  /** A tap that came here is a new one, however short ago the last one was: whoever taps every other second waited for ever. */
  const hearTap = (): void => {
    isOver = true;
    lookAgain();
  };
  const stop = (): void => {
    window.clearInterval(timer);
    window.removeEventListener("click", hearTap);
  };
  return {
    stop,
    wait: () => {
      stop();
      // For the browser a touch counts for five seconds. The one before the whole screen was left must be over, or Back would seem to
      // do nothing.
      isOver = !navigator.userActivation.isActive;
      window.addEventListener("click", hearTap);
      lookAgain();
    },
  };
}
