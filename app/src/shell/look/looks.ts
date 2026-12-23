// The looks of this build. app/test/styles.test.ts compares this list with the files in looks/.

/**
 * Every look: the word in `<html data-look>` and the name of its block of values, `looks/<look>.css`. The first one is what
 * the page has before any script has run.
 */
export const LOOKS = ["glass", "dusk"] as const;

/** Names one look. */
export type Look = (typeof LOOKS)[number];
