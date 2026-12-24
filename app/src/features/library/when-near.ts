// Waits until something is about to scroll into view.

/** What waits, and what to do when it is near. */
const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;

function createObserver(): IntersectionObserver {
  return new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer?.unobserve(target);
        waiting.get(target)?.();
      }
    },
    // One window ahead, so that a picture is there before the eye is. A browser that does not know it begins at the edge.
    { scrollMargin: "100%" },
  );
}

/**
 * Calls back once, as soon as an element is less than a window away from what can be seen. One observer of the browser
 * serves all, because five hundred would cost more than they save.
 *
 * @returns The function that ends the waiting.
 */
export function whenNear(element: Element, onNear: () => void): () => void {
  observer ??= createObserver();
  waiting.set(element, onNear);
  observer.observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}
