// What a paragraph of an office document becomes, whichever of the three formats it is written in.
import { type Content, makeElement, type MarkupElement, walk, write } from "@app/engines/books";
import { joinPieces, type Piece } from "./pieces.ts";

/** What a format says of a paragraph. */
export interface ParagraphLook {
  /** 0 for the title of the book, from 1 on for its headings. Missing for a text. */
  readonly level?: number | undefined;
  readonly isSubtitle?: boolean | undefined;
  readonly isQuotation?: boolean | undefined;
  /** Left and both sides are missing here: which of them a book has, its reader chooses. */
  readonly align?: "center" | "right" | undefined;
}

/**
 * Says what the name of a style means. Word and LibreOffice bring styles whose names are English in every language, and what they do not say
 * comes from elsewhere: from the style on which they are based.
 */
export function lookOfName(
  name: string,
): Pick<ParagraphLook, "level" | "isSubtitle" | "isQuotation"> {
  const small = name.toLowerCase();
  const heading = /^heading ([1-9])$/.exec(small)?.[1];
  if (small === "title" || heading !== undefined) return { level: Number(heading ?? "0") };
  if (small === "subtitle") return { isSubtitle: true };
  return /^(?:(?:intense )?quote|quotations|block text)$/.test(small) ? { isQuotation: true } : {};
}

/** Whether a style is that of a line in the list of contents that Word has made. The reader makes its own. */
export const isContentsName = (name: string): boolean => /^toc \d/i.test(name);

/** Makes the element of a paragraph. A blank one is an empty line, unless it is a heading, which has nothing to say then. */
export function writeParagraph(pieces: readonly Piece[], look: ParagraphLook): Content {
  const content = joinPieces(pieces);
  if (isBlank(content)) return look.level === undefined ? [makeElement("div", EMPTY, content)] : [];
  if (look.level !== undefined) {
    return [makeElement(`h${String(Math.min(look.level + 1, 6))}`, {}, content)];
  }
  return [write("p", classOf(look), content)];
}

const EMPTY = { class: "empty-line" };

function classOf({ isSubtitle, isQuotation, align }: ParagraphLook): string | undefined {
  if (isSubtitle) return "subtitle";
  return isQuotation ? "cite" : align;
}

/** Leaves one of several empty lines, and none at either end: they are how a typewriter makes space. */
export function tidyLines(blocks: Content): Content {
  const last = blocks.findLastIndex((block) => !isEmptyLine(block));
  return blocks.slice(0, last + 1).filter((block, index) => {
    if (!isEmptyLine(block)) return true;
    const before = blocks[index - 1];
    return before !== undefined && !isEmptyLine(before);
  });
}

/** One with the goal of a link in it stays. */
function isEmptyLine(block: Content[number]): boolean {
  return (
    typeof block !== "string" &&
    block.name === "div" &&
    block.attributes === 'class="empty-line"' &&
    block.content.length === 0
  );
}

/** Says whether there is neither a letter nor a picture. */
export function isBlank(content: Content): boolean {
  for (const node of walk(makeElement("", {}, content))) {
    if (typeof node === "string" ? node.trim() !== "" : node.name === "img") return false;
  }
  return true;
}

/** Marks the place to which a link leads. */
export const markPlace = (id: string): MarkupElement => makeElement("span", { id });
