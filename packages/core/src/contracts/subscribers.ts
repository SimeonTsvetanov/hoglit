// The list behind every `subscribe` that has no value to tell, only that something has changed.

/** Those who want to know of a change. */
export interface Subscribers {
  /**
   * Adds one and returns the function that ends it. The same function given twice is two subscribers, as two parts of a
   * screen can be.
   */
  readonly add: (onChange: () => void) => () => void;
  /** Tells each of them, in the order they came. */
  readonly callAll: () => void;
}

/**
 * Creates an empty list of subscribers.
 *
 * @param report - Gets what a subscriber threw. The others are told all the same. Core has no console, so whoever makes
 * the list writes it down, with the name of its own `subscribe`.
 *
 * @example
 * const subscribers = createSubscribers((cause) => {
 *   console.error("A function given to subscribe of the clock failed. The cause follows; repair it.", cause);
 * });
 * return { current: () => time, subscribe: subscribers.add };
 */
export function createSubscribers(report: (cause: unknown) => void): Subscribers {
  // Each call of `add` gets an object of its own, so the same function added twice is also removed one at a time.
  const subscribers = new Set<{ readonly onChange: () => void }>();
  return {
    add: (onChange) => {
      const subscriber = { onChange };
      subscribers.add(subscriber);
      return () => {
        subscribers.delete(subscriber);
      };
    },
    callAll: () => {
      // A copy: a Set also visits what is added during the loop, so one that subscribes again whenever it is called
      // would never let the loop end. The copy still holds one that another has just ended, so that is asked for.
      for (const subscriber of [...subscribers]) {
        if (!subscribers.has(subscriber)) continue;
        try {
          subscriber.onChange();
        } catch (cause: unknown) {
          report(cause);
        }
      }
    },
  };
}
