// The looks of this build. app/test/styles.test.ts compares this list with the files in looks/.

/** Every look: the word in `<html data-look>` and the name of its block of values, `looks/<look>.css`. */
export const LOOKS = ["glass"] as const;

/** Names one look. */
export type Look = (typeof LOOKS)[number];
