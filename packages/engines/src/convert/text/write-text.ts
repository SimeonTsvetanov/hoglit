// Writes a book as a text file, bare or with the few signs of Markdown.
import type { Result } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import {
  type Block,
  type Inline,
  PLAIN,
  plainText,
  type TableBlock,
  type TextBlock,
} from "../blocks/block.ts";
import { loadBlocks } from "../blocks/load-blocks.ts";
import type { Writer } from "../wishes.ts";
import { markdownLine } from "./markdown-line.ts";

/** How the blocks of a book are written in one of the two formats. */
interface TextForm {
  /** What stands before everything. */
  readonly start: string;
  readonly title: (title: string, authors: readonly string[]) => string;
  readonly block: (block: Block) => string;
}

/** Older programs know by these three bytes that the letters are not Latin. */
const BYTE_ORDER_MARK = "\uFEFF";
/** Three spaces for each list inside of a list. */
const STEP = "   ";

const BARE: TextForm = {
  start: BYTE_ORDER_MARK,
  title: (title, authors) => [title.toUpperCase(), authors.join(", ")].filter(Boolean).join("\n"),
  block: (block) => {
    if (block.kind === "rule") return "* * *";
    if (block.kind === "table") {
      return tableLines(block, plainText)
        .map((cells) => cells.join("\t"))
        .join("\n");
    }
    const text = plainText(block.content);
    return indent(block, block.role.name === "heading" ? `\n${text}` : text);
  },
};

const MARKDOWN: TextForm = {
  start: "",
  title: (title, authors) => [`# ${title}`, authors.join(", ")].filter(Boolean).join("\n\n"),
  block: (block) => {
    if (block.kind === "rule") return "---";
    if (block.kind === "table") return markdownTable(block);
    if (block.role.name === "code") return `\`\`\`\n${plainText(block.content)}\n\`\`\``;
    if (block.role.name === "heading") {
      const title = markdownLine([{ kind: "run", text: plainText(block.content), look: PLAIN }]);
      return `${"#".repeat(Math.min(6, block.role.level + 1))} ${title.replaceAll("\n", " ")}`;
    }
    const line = markdownLine(block.content);
    const written = indent(block, line.replaceAll("\n", "  \n"));
    return block.isQuote ? written.replaceAll(/^/gm, "> ") : written;
  },
};

/** Puts the mark before an item of a list, and its further lines under the first one. */
function indent({ role }: TextBlock, text: string): string {
  if (role.name !== "item" || text === "") return text;
  const edge = STEP.repeat(role.depth - 1);
  const mark = role.mark === "•" ? "-" : role.mark;
  return `${edge}${mark === "" ? STEP : `${mark} `}${text.replaceAll("\n", `\n${edge}${STEP}`)}`;
}

const tableLines = (
  { rows }: TableBlock,
  write: (cell: readonly Inline[]) => string,
): readonly (readonly string[])[] =>
  rows.map(({ cells }) => cells.map((cell) => write(cell).replaceAll(/\s*\n\s*/g, " ")));

function markdownTable(table: TableBlock): string {
  const lines = tableLines(table, (cell) => markdownLine(cell).replaceAll("|", "\\|"));
  const width = Math.max(...lines.map((cells) => cells.length));
  const row = (cells: readonly string[]): string =>
    `| ${Array.from({ length: width }, (_, index) => cells[index] ?? "").join(" | ")} |`;
  // The first row is a head there in any case.
  const [head = [], ...rest] = lines;
  return [row(head), row(Array.from({ length: width }, () => "---")), ...rest.map(row)].join("\n");
}

/** Writes a text file, or a Markdown file when that is wanted. */
export const writeText: Writer = async ({
  content,
  wishes,
  onChapter,
  signal,
}): Promise<Result<Blob>> => {
  const form = wishes.target === "md" ? MARKDOWN : BARE;
  const { title, authors } = content.about;
  const parts: BlobPart[] = [form.start, form.title(title, authors), "\n\n"];
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await loadBlocks(content, chapter, { mayAddTitles: false });
    if (!read.ok) return read;
    const written = read.value.map(form.block);
    const text = written.filter((block) => block.trim() !== "").join("\n\n");
    if (text !== "") parts.push(text, "\n\n");
    onChapter(chapter + 1);
  }
  return { ok: true, value: new Blob(parts, { type: TARGET_FORMATS[wishes.target].mediaType }) };
};
