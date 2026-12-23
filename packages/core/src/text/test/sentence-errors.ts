// Compares our sentences with those that a person marked by hand (samples/README.md, "How sentences are marked").
import { splitSentences } from "@app/core/text";
import { readMarkedText, readRecord, type MarkedTextName } from "@app/samples";

/** What `splitSentences` gets wrong in a marked text. Each place is a few words on both sides of a "|". */
export interface SentenceErrors {
  /** How many sentences the person marked. */
  readonly sentences: number;
  /** Marked ends that were not found: two sentences stay together. */
  readonly missed: readonly string[];
  /** Ends that nobody marked: a sentence is torn. */
  readonly falseEnds: readonly string[];
}

/** Returns where each part of a paragraph ends; the last one is left out, because it ends with the paragraph anyway. */
function endsOf(parts: readonly string[]): readonly number[] {
  let end = 0;
  return parts.slice(0, -1).map((part) => (end += part.length));
}

function wordsAround(paragraph: string, end: number): string {
  return `${paragraph.slice(Math.max(0, end - 20), end)}|${paragraph.slice(end, end + 12)}`;
}

/** Splits every paragraph of a marked text, in the language its record names, and lists the differences. */
export function findSentenceErrors(name: MarkedTextName): SentenceErrors {
  const { paragraphs } = readMarkedText(name);
  const { language } = readRecord(name);
  const compared = paragraphs.map((sentences) => {
    const paragraph = sentences.join(" ");
    const marked = endsOf(sentences.map((sentence) => `${sentence} `));
    const found = endsOf(splitSentences(paragraph, language));
    return {
      missed: marked
        .filter((end) => !found.includes(end))
        .map((end) => wordsAround(paragraph, end)),
      falseEnds: found
        .filter((end) => !marked.includes(end))
        .map((end) => wordsAround(paragraph, end)),
    };
  });
  return {
    sentences: paragraphs.flat().length,
    missed: compared.flatMap(({ missed }) => missed),
    falseEnds: compared.flatMap(({ falseEnds }) => falseEnds),
  };
}
