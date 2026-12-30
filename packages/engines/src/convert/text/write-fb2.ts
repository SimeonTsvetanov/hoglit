// Writes a book as FB2, one file of XML with its pictures at the end. What may stand where is taken from the schema of the format,
// FictionBook 2.0 (https://github.com/gribuser/fb2), read on 2026-12-30.
import type { Result } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import type { Block, Inline, TextBlock } from "../blocks/block.ts";
import { loadBlocks } from "../blocks/load-blocks.ts";
import type { Goal } from "../content/book-content.ts";
import { languageOf, titleOf } from "../epub/package-file.ts";
import { toBase64 } from "../pictures/base64.ts";
import { escapeXml } from "../tree/write-xhtml.ts";
import { namesInBlocks, type PlacedPicture, type Writer, type Writing } from "../wishes.ts";

/** The file while it is written. */
interface OpenFile extends Writing {
  readonly binaries: string[];
  /** Ids that are written. */
  readonly ids: Set<string>;
  /** Where an id leads that had to give way to another one at the same paragraph. */
  readonly others: Map<string, string>;
}

const nameOf = ({ chapter, id }: Goal): string =>
  `c${String(chapter)}${id === undefined ? "" : `-${id}`}`;

/** Writes an FB2. */
export const writeFb2: Writer = async (writing): Promise<Result<Blob>> => {
  const { content, pictures, onChapter, signal } = writing;
  const file: OpenFile = { ...writing, binaries: [], ids: new Set(), others: new Map() };
  const keep = ({ file: id, mediaType, bytes }: PlacedPicture): void => {
    file.binaries.push(
      `<binary id="${id}" content-type="${mediaType}">${toBase64(bytes)}</binary>`,
    );
  };
  const { cover } = content;
  const failure = cover === undefined ? undefined : await pictures.prepare([cover], keep);
  if (failure !== undefined) return { ok: false, error: failure };
  const sections: string[] = [];
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await loadBlocks(content, chapter, { mayAddTitles: true });
    if (!read.ok) return read;
    const lost = await pictures.prepare(namesInBlocks(read.value), keep);
    if (lost !== undefined) return { ok: false, error: lost };
    sections.push(writeSections(file, read.value, chapter));
    onChapter(chapter + 1);
  }
  const parts = [
    `<?xml version="1.0" encoding="UTF-8"?>\n<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">\n`,
    writeDescription(file),
    `<body>`,
    ...sections.map((section) => leadLinks(file, section)),
    `</body>\n`,
    ...file.binaries,
    `</FictionBook>`,
  ];
  return { ok: true, value: new Blob(parts, { type: TARGET_FORMATS.fb2.mediaType }) };
};

/** Links are written before it is known where all ids stand. One to an id that is nowhere leads to its chapter. */
function leadLinks({ ids, others }: OpenFile, section: string): string {
  return section.replaceAll(/l:href="#(c\d+)(-[^"]+)"/g, (_, chapter: string, id: string) => {
    const name = others.get(chapter + id) ?? chapter + id;
    return `l:href="#${ids.has(name) ? name : chapter}"`;
  });
}

function writeDescription({ content, pictures, wishes }: OpenFile): string {
  const { about, cover } = content;
  const { series } = about;
  const picture = cover === undefined ? undefined : pictures.find(cover);
  const authors = about.authors.length === 0 ? [""] : about.authors;
  const day = wishes.made.at.toISOString().slice(0, 10);
  return [
    `<description><title-info><genre>narrative</genre>`,
    ...authors.map(writeAuthor),
    `<book-title>${escapeXml(titleOf(about))}</book-title>`,
    picture ? `<coverpage><image l:href="#${picture.file}"/></coverpage>` : "",
    `<lang>${languageOf(about)}</lang>`,
    series ? writeSeries(series) : "",
    `</title-info><document-info><author><nickname>Hoglit</nickname></author><program-used>Hoglit</program-used>`,
    `<date value="${day}">${day}</date><id>${wishes.made.id}</id><version>1.0</version></document-info></description>\n`,
  ].join("");
}

const writeSeries = ({
  name,
  number,
}: {
  readonly name: string;
  readonly number?: number | undefined;
}): string =>
  // The number of a series is a whole one there.
  `<sequence name="${escapeXml(name)}"${Number.isInteger(number) ? ` number="${String(number)}"` : ""}/>`;

/** The last word is the surname, as in most languages with this alphabet or that. */
function writeAuthor(author: string): string {
  const words = author.split(/\s+/).filter(Boolean).map(escapeXml);
  const last = words.pop();
  if (last === undefined) return `<author><nickname>–</nickname></author>`;
  if (words.length === 0) return `<author><nickname>${last}</nickname></author>`;
  const [first = "", ...middle] = words;
  const between = middle.length === 0 ? "" : `<middle-name>${middle.join(" ")}</middle-name>`;
  return `<author><first-name>${first}</first-name>${between}<last-name>${last}</last-name></author>`;
}

/** With each heading a section begins, because the contents there are nothing but the titles of the sections. */
function writeSections(file: OpenFile, blocks: readonly Block[], chapter: number): string {
  const parts: string[] = [];
  let title: string[] = [];
  let content: string[] = [];
  let id = nameOf({ chapter, id: undefined });
  const close = (): void => {
    if (title.length === 0 && content.length === 0) return;
    const head = title.length === 0 ? "" : `<title>${title.join("")}</title>`;
    file.ids.add(id);
    parts.push(`<section id="${escapeXml(id)}">${head}${writeInside(content)}</section>\n`);
    [title, content, id] = [
      [],
      [],
      `${nameOf({ chapter, id: undefined })}-s${String(parts.length)}`,
    ];
  };
  for (const block of blocks) {
    if (block.kind === "text" && block.role.name === "heading") {
      // Two headings one behind the other are one title with two lines.
      if (content.length > 0) close();
      for (const other of block.ids) file.others.set(nameOf({ chapter, id: other }), id);
      title.push(...paragraphs(file, block.content));
    } else content.push(writeBlock(file, block, chapter));
  }
  close();
  return (
    parts.join("") ||
    `<section id="${nameOf({ chapter, id: undefined })}"><empty-line/></section>\n`
  );
}

/** A section may begin with one picture, and then has to have something else before the next one. */
function writeInside([first, ...others]: readonly string[]): string {
  if (first === undefined) return "<empty-line/>";
  const isBare = first.startsWith("<image") && (others[0]?.startsWith("<image") ?? true);
  return [first, isBare ? "<empty-line/>" : "", ...others].join("");
}

/** Returns the id of a paragraph, and remembers the others that lead there too. */
function claimId(file: OpenFile, ids: readonly string[], chapter: number): string {
  const [first, ...others] = ids.map((id) => nameOf({ chapter, id }));
  if (first === undefined) return "";
  file.ids.add(first);
  for (const other of others) file.others.set(other, first);
  return ` id="${escapeXml(first)}"`;
}

function writeBlock(file: OpenFile, block: Block, chapter: number): string {
  if (block.kind === "rule") return `<subtitle>* * *</subtitle>`;
  const id = claimId(file, block.ids, chapter);
  if (block.kind === "table") {
    const rows = block.rows.map(({ isHead, cells }) => {
      const name = isHead ? "th" : "td";
      const written = cells.map(
        (cell) => `<${name}>${paragraphLines(file, cell).join(" ")}</${name}>`,
      );
      return `<tr>${written.join("")}</tr>`;
    });
    return `<table${id}>${rows.join("")}</table>`;
  }
  const [alone, ...further] = block.content;
  if (alone?.kind === "picture" && further.length === 0) return writePicture(file, alone.name, id);
  return writeParagraphs(file, block, id);
}

function writeParagraphs(file: OpenFile, block: TextBlock, id: string): string {
  const { role } = block;
  const mark = role.name === "item" && role.mark !== "" ? `${role.mark} ` : "";
  const lines = paragraphLines(file, block.content);
  const written = lines
    .map((line, index) => `<p${index === 0 ? id : ""}>${index === 0 ? mark : ""}${line}</p>`)
    .join("");
  return block.isQuote ? `<cite>${written}</cite>` : written;
}

const paragraphs = (file: OpenFile, content: readonly Inline[]): readonly string[] =>
  paragraphLines(file, content).map((line) => `<p>${line}</p>`);

/** There is no end of a line inside of a paragraph, so each line is one of its own. */
function paragraphLines(file: OpenFile, content: readonly Inline[]): readonly string[] {
  const lines: string[] = [];
  let line = "";
  for (const inline of content) {
    if (inline.kind === "picture") {
      line += writePicture(file, inline.name, "");
      continue;
    }
    for (const [index, text] of inline.text.split("\n").entries()) {
      if (index > 0) {
        lines.push(line);
        line = "";
      }
      line += writeRun(file, text, inline.look);
    }
  }
  return [...lines, line];
}

function writePicture({ pictures }: OpenFile, name: string, id: string): string {
  const picture = pictures.find(name);
  return picture ? `<image${id} l:href="#${picture.file}"/>` : "";
}

function writeRun(
  { content }: OpenFile,
  text: string,
  look: Extract<Inline, { readonly kind: "run" }>["look"],
): string {
  if (text === "") return "";
  const names = [
    ...(look.isBold ? ["strong"] : []),
    ...(look.isItalic ? ["emphasis"] : []),
    ...(look.isStruck ? ["strikethrough"] : []),
    ...(look.shift === "up" ? ["sup"] : []),
    ...(look.shift === "down" ? ["sub"] : []),
    ...(look.isCode ? ["code"] : []),
  ];
  const written = names.reduceRight(
    (inside, name) => `<${name}>${inside}</${name}>`,
    escapeXml(text),
  );
  const goal = look.link === undefined ? undefined : content.goalOf(look.link);
  return goal ? `<a l:href="#${escapeXml(nameOf(goal))}">${written}</a>` : written;
}
