// Where a sentence begins in the text of a chapter. `core.text` cuts one paragraph into its sentences, but only the markup
// tells where a paragraph begins and ends.
import { splitSentences } from "@app/core/text";
import { namesIn } from "./names-in.ts";

const XHTML = "http://www.w3.org/1999/xhtml";
/** What stands inside a line. Everything else parts two paragraphs: a block, a cell, and a name we have not thought of. */
const INSIDE_A_LINE = namesIn(`
  a abbr b bdi bdo big br cite code data del dfn em font i img ins kbd mark q rb rp rt rtc ruby s samp small span strike
  strong sub sup time tt u var wbr
`);
/**
 * Stands for a `<br>` while the sentences are looked for: they are parted by a gap, and in the text a `<br>` is nothing. A
 * rare sign that means the same, so that it can be told from the text; where a book has it, a space takes its place.
 */
const LINE_END = "\u2028";

/** Tells whether an element stands inside a line of text. A drawing or a formula does, with all that is in it. */
export function isInsideALine({ localName, namespaceURI }: Element): boolean {
  return namespaceURI !== XHTML || INSIDE_A_LINE.has(localName);
}

/**
 * Returns the offset at which the sentence around a character begins. It can be that of a space in front of the sentence.
 *
 * @param body - A chapter or a piece of one, as the cleaning gives it: without a break of ours in it.
 * @param offset - Of a character, counted in the text of `body`.
 * @param language - The language of the text, for the abbreviations.
 */
export function findSentenceStart(body: Element, offset: number, language: string): number {
  const paragraph = findParagraph(body, offset);
  let { start } = paragraph;
  for (const sentence of splitSentences(paragraph.text, language)) {
    const next = start + sentence.replaceAll(LINE_END, "").length;
    if (next > offset) break;
    start = next;
  }
  return start;
}

/** The text between two edges of blocks. */
interface Paragraph {
  /** The offset of its first character. */
  readonly start: number;
  /** With a {@link LINE_END} for each `<br>`, which does not count in an offset. */
  readonly text: string;
}

function findParagraph(body: Element, offset: number): Paragraph {
  const nodes = body.ownerDocument.createTreeWalker(
    body,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  let block = body;
  let start = 0;
  let end = 0;
  let text = "";
  for (let node = nodes.nextNode(); node !== null; node = nodes.nextNode()) {
    const around = node instanceof Element ? node : blockAround(node, body);
    const isEdge = node instanceof Element ? !isInsideALine(node) : around !== block;
    if (isEdge) {
      if (end > offset) break;
      block = around;
      start = end;
      text = "";
    }
    if (node instanceof Text) {
      text += node.data.replaceAll(LINE_END, " ");
      end += node.length;
    } else if (around.localName === "br") text += LINE_END;
  }
  return { start, text };
}

/** Returns the block in whose lines a text stands, which can be `body` itself. */
export function blockAround(text: Node, body: Element): Element {
  let around = text.parentElement ?? body;
  while (around !== body && isInsideALine(around)) around = around.parentElement ?? body;
  return around;
}
