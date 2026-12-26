// Whether a recording stands on the shelf. Who shows how one is started is fetched only then: many readers never have one.
const { promise, resolve } = Promise.withResolvers<true>();

/** Fulfilled as soon as a recording stands on the shelf. */
export const recordingsExpected: Promise<true> = promise;

/** Tells that a recording stands on the shelf. More than once does no harm. */
export const expectRecordings: () => void = () => {
  resolve(true);
};
