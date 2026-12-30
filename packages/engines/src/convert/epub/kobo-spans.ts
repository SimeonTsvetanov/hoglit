// What a Kobo wants of a chapter before it uses its own, quicker reader with the statistics and the marks: a box around everything,
// and each sentence in an element with a number. The rules are those of kepubify 5.1.0 (MIT, © 2017–2026 Patrick Gaskin,
// https://github.com/pgaskin/kepubify), read on 2026-12-30 and written anew.
import { type BookElement, type BookNode, element, isGap } from "../tree/node.ts";

/** Stands at the end of the head of each chapter. */
export const KOBO_HEAD =
  '<style type="text/css" class="kobostylehacks">div#book-inner { margin-top: 0; margin-bottom: 0;}</style>';

/** With each of these a new paragraph begins. */
const PARAGRAPHS: ReadonlySet<string> = new Set("p ol ul table h1 h2 h3 h4 h5 h6".split(" "));
/** In these nothing is numbered. */
const LEFT_ALONE: ReadonlySet<string> = new Set("pre svg math".split(" "));
/** The end of a sentence, with the gap behind it. */
const SENTENCE_END = /(?<=[.!?]['"”’“…]?\s+)(?=\S)/;

/** Prepares a chapter for a Kobo. */
export function addKoboSpans(body: BookElement): BookElement {
  let paragraph = 0;
  let segment = 0;
  let isNew = false;
  const number = (content: BookNode): BookElement => {
    if (isNew) {
      paragraph += 1;
      segment = 0;
      isNew = false;
    }
    segment += 1;
    const id = `kobo.${String(paragraph)}.${String(segment)}`;
    return element(
      "span",
      [content],
      new Map([
        ["class", "koboSpan"],
        ["id", id],
      ]),
    );
  };
  const numberText = (text: string, parent: string): readonly BookNode[] =>
    text
      .split(SENTENCE_END)
      .filter((piece) => piece !== "")
      .map((piece) => (isGap(piece) && parent !== "p" ? piece : number(piece)));
  const visit = (node: BookElement): BookElement => {
    if (LEFT_ALONE.has(node.name)) return node;
    if (PARAGRAPHS.has(node.name)) isNew = true;
    if (node.name === "img") {
      isNew = true;
      return number(node);
    }
    const content = node.content.flatMap((inside) =>
      typeof inside === "string" ? numberText(inside, node.name) : visit(inside),
    );
    return { ...node, content };
  };
  const { content } = visit(body);
  const box = (id: string, inside: readonly BookNode[]): BookElement =>
    element("div", inside, new Map([["id", id]]));
  return { ...body, content: [box("book-columns", [box("book-inner", content)])] };
}
