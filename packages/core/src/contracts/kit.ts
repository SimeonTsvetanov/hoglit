// The form of a kit: the set of promises that every piece of a socket, or every body of a port, has to keep.

/**
 * One promise, as data and not as a test: so a test can also show that a deliberately broken piece fails it.
 *
 * @example
 * it.each(STORAGE_KIT)("$promise", ({ run }) => run(createBench()));
 */
export interface KitCheck<Bench> {
  /** One English sentence, read as the name of the test. */
  readonly promise: string;
  /** Rejects when the promise is broken. The bench holds the piece and what is needed to try it. */
  readonly run: (bench: Bench) => Promise<void>;
}
