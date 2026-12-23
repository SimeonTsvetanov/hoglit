// Reads a chapter in which it is marked by hand where each sentence ends. The marks are line breaks: one sentence on each
// line, an empty line after each paragraph. samples/README.md says what counts as one sentence.

/** A chapter and its sentences. */
export interface MarkedText {
  /** The chapter as a program gets it, without marks: one space between two sentences, an empty line between paragraphs. */
  readonly text: string;
  /** The sentences of each paragraph, in order. */
  readonly paragraphs: readonly (readonly string[])[];
}

/** Takes the marks out of a file. A line that begins with `#` speaks to people and is no text. */
export function readMarks(file: string): MarkedText {
  const paragraphs = file
    .replaceAll(/^#.*(\n|$)/gm, "")
    .trim()
    .split(/\n{2,}/) // more than one empty line is left where a comment stood between two paragraphs
    .map((paragraph) => paragraph.split("\n"));
  return {
    text: paragraphs.map((sentences) => sentences.join(" ")).join("\n\n"),
    paragraphs,
  };
}
