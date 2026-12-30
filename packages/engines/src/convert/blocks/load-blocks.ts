// Reads a chapter as blocks, with a heading wherever the contents of the book lead.
import type { Result } from "@app/core/contracts";
import type { BookContent, ContentsLine } from "../content/book-content.ts";
import { type Block, PLAIN, plainText, type TextBlock } from "./block.ts";
import { readClassLooks } from "./class-looks.ts";
import { readBlocks } from "./read-blocks.ts";

/** How headings come about. */
interface HeadingOptions {
  /** Whether a line of the contents that leads to no title in the text puts one there. */
  readonly mayAddTitles: boolean;
}

/** Reads the blocks of one chapter. */
export async function loadBlocks(
  content: BookContent,
  chapter: number,
  options: HeadingOptions,
): Promise<Result<readonly Block[]>> {
  const read = await content.loadChapter(chapter);
  if (!read.ok) return read;
  const { body, styles } = read.value;
  const blocks = readBlocks(body, readClassLooks(styles));
  const lines = content.contents.filter((line) => line.chapter === chapter);
  return { ok: true, value: placeHeadings(blocks, lines, options) };
}

/**
 * Makes headings of the paragraphs to which the contents lead. Many books have their titles in plain paragraphs, and a format that
 * builds its contents from the headings would have none for them.
 */
export function placeHeadings(
  blocks: readonly Block[],
  lines: readonly ContentsLine[],
  { mayAddTitles }: HeadingOptions,
): readonly Block[] {
  const placed = [...blocks];
  for (const line of lines) {
    const at = placed.findIndex((block) => line.id === undefined || idsOf(block).includes(line.id));
    if (at === -1) continue;
    const title = placed.findIndex(
      (block, index) => index >= at && index < at + 3 && isTitle(block, line),
    );
    const block = placed[title];
    const level = Math.min(6, line.depth + 1);
    if (block?.kind === "text") {
      placed[title] = { ...block, role: { name: "heading", level } };
    } else if (mayAddTitles && !isPicture(placed[at])) {
      placed.splice(at, 0, titleBlock(line, level));
    }
  }
  return placed;
}

const idsOf = (block: Block): readonly string[] => (block.kind === "rule" ? [] : block.ids);

const lettersOf = (text: string): string => text.toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, "");

function isTitle(block: Block, { title }: ContentsLine): boolean {
  if (block.kind !== "text") return false;
  if (block.role.name === "heading") return true;
  const [text, wanted] = [lettersOf(plainText(block.content)), lettersOf(title)];
  // "Chapter 1" may stand in one paragraph, and the rest of the title in the next.
  return text !== "" && (text === wanted || (text.length > 3 && wanted.startsWith(text)));
}

const isPicture = (block: Block | undefined): boolean =>
  block?.kind === "text" && plainText(block.content).trim() === "";

const titleBlock = ({ title, id }: ContentsLine, level: number): TextBlock => ({
  kind: "text",
  role: { name: "heading", level },
  content: [{ kind: "run", text: title, look: PLAIN }],
  ids: id === undefined ? [] : [id],
  align: undefined,
  isQuote: false,
});
