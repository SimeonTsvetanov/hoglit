// The texts of the sample shelf as chapters, for the tests that write a place in one and look for it again.
import { MARKED_TEXTS, PLAIN_TEXTS, readMarkedText, readText } from "@app/samples";

/** A text of the shelf with its name. */
export interface SampleChapter {
  readonly name: string;
  readonly text: string;
}

/** Every text of the sample shelf, English and Bulgarian, each as one chapter. */
export const SAMPLE_CHAPTERS: readonly SampleChapter[] = [
  ...PLAIN_TEXTS.map((name) => ({ name, text: readText(name) })),
  ...MARKED_TEXTS.map((name) => ({ name, text: readMarkedText(name).text })),
];
