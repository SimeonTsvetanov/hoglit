// A finger on the glass: the page follows it, and the moment it leaves, the page goes on to the next picture. Where the page scrolls
// by itself, and for two fingers or a row that is moved sideways, the browser keeps the touch.

/** So far, in pixels, a finger has to go before it is clear where it wants to go. */
const CLEAR = 6;
/** A finger that went less than this, in pixels, changed its mind. */
const ENOUGH = 24;

/** What the page does for a finger. */
export interface FingerAnswers {
  /** Says whether the page leaves this touch to the browser. `push` is how far the page would scroll; less than 0 is up. */
  readonly isForTheBrowser: (push: number) => boolean;
  /** A finger has taken hold of the page. */
  readonly onHold: () => void;
  /** The finger has left. `push` is how far it has moved the page, or 0 where it changed its mind. */
  readonly onLeave: (push: number) => void;
}

/** A touch that the page follows. */
interface Hold {
  readonly finger: number;
  /** How far the page was scrolled when the finger came. */
  readonly page: number;
  readonly isOurs: boolean;
}

/** Listens for fingers. */
export function listenForFingers(answers: FingerAnswers): void {
  let begun: Touch | undefined;
  let hold: Hold | undefined;

  const begin = ({ touches, target }: TouchEvent): void => {
    const isInMenu = target instanceof Element && target.closest("[popover]") !== null;
    begun = touches.length === 1 && !isInMenu ? touches[0] : undefined;
    if (hold?.isOurs === true) answers.onLeave(0);
    hold = undefined;
  };
  const move = (event: TouchEvent): void => {
    const now = event.touches[0];
    if (begun === undefined || now === undefined || event.touches.length > 1) return;
    const push = begun.clientY - now.clientY;
    const aside = Math.abs(begun.clientX - now.clientX);
    if (hold === undefined) {
      if (Math.max(Math.abs(push), aside) < CLEAR) return;
      const isOurs = event.cancelable && Math.abs(push) > aside && !answers.isForTheBrowser(push);
      hold = { finger: now.clientY, page: window.scrollY, isOurs };
      if (isOurs) answers.onHold();
    }
    if (!hold.isOurs) return;
    event.preventDefault();
    window.scrollTo({ top: hold.page + hold.finger - now.clientY, behavior: "instant" });
  };
  const end = (event: TouchEvent): void => {
    const last = event.changedTouches[0];
    if (hold?.isOurs === true && last !== undefined) {
      const push = hold.finger - last.clientY;
      answers.onLeave(Math.abs(push) < ENOUGH ? 0 : push);
    }
    hold = undefined;
    begun = undefined;
  };

  window.addEventListener("touchstart", begin, { passive: true });
  // Not passive: the browser would scroll as well.
  window.addEventListener("touchmove", move, { passive: false });
  window.addEventListener("touchend", end);
  window.addEventListener("touchcancel", end);
}
