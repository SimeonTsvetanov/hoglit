// Lists. Word and RTF number single paragraphs and say how deep each stands; HTML puts lists into the lines of lists.
import { type Content, makeElement, type MarkupElement } from "@app/engines/books";

/** One line of a list. */
export interface ListLine {
  /** 0 for the outermost list. */
  readonly depth: number;
  /** How its list is numbered, as HTML writes it, or `undefined` for a list with dots. */
  readonly type: "1" | "a" | "A" | "i" | "I" | undefined;
  /** Its number in a numbered list. */
  readonly number: number;
  readonly content: Content;
}

/** Makes lists of lines that follow one another. It calls itself for a deeper list, of which Word has nine at most. */
export function nestLists(lines: readonly ListLine[]): readonly MarkupElement[] {
  const lists: {
    readonly first: ListLine;
    readonly items: { line: ListLine; under: ListLine[] }[];
  }[] = [];
  const top = Math.min(...lines.map(({ depth }) => depth));
  for (const line of lines) {
    const last = lists.at(-1);
    const lastItem = last?.items.at(-1);
    if (line.depth > top && lastItem !== undefined) lastItem.under.push(line);
    else if (last !== undefined && follows(line, lastItem?.line)) {
      last.items.push({ line, under: [] });
    } else lists.push({ first: line, items: [{ line, under: [] }] });
  }
  return lists.map(({ first, items }) =>
    makeElement(
      first.type === undefined ? "ul" : "ol",
      {
        type: first.type,
        start: first.type && first.number !== 1 ? String(first.number) : undefined,
      },
      items.map(({ line, under }) =>
        makeElement("li", {}, [...line.content, ...(under.length === 0 ? [] : nestLists(under))]),
      ),
    ),
  );
}

/** Whether a line goes on with the list of the one before it. */
function follows(line: ListLine, before: ListLine | undefined): boolean {
  if (before === undefined || line.type !== before.type) return false;
  return line.type === undefined || line.number === before.number + 1;
}
