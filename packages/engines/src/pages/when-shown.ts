// The moments of a page: when it is there, and when it was seen.

/**
 * Waits for the first page, and tells whether it is there. It is not when the element around it leaves the window first, because the
 * reader tapped Back while the book opened: a frame outside the page never loads, and `showing` would wait for it for ever.
 * Later pieces come into the same frame, so only the first one can wait like that.
 */
export async function isShownOnPage(showing: Promise<void>, around: HTMLElement): Promise<boolean> {
  const { promise: gone, resolve: tellGone } = Promise.withResolvers<false>();
  const lookForIt = (): void => {
    // A moment later, because `destroy` fails until the paginator has made its frame.
    if (!around.isConnected) setTimeout(tellGone, 0, false);
  };
  const observer = new MutationObserver(lookForIt);
  observer.observe(document, { childList: true, subtree: true });
  lookForIt(); // the host may have left while the chapter was read
  try {
    return await Promise.race([showing.then(() => true), gone]);
  } finally {
    observer.disconnect();
  }
}

/**
 * Puts work off until the new page is on the screen, and does it once for all that asked meanwhile. While the window is hidden
 * nothing is painted, so nothing is done.
 */
export function planAfterPaint(work: () => void): () => void {
  let isPlanned = false;
  return () => {
    if (isPlanned) return;
    isPlanned = true;
    requestAnimationFrame(() => {
      setTimeout(() => {
        isPlanned = false;
        work();
      });
    });
  };
}
