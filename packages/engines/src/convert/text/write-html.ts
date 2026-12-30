// Writes a book as one page for a browser, with its pictures and styles in it.
import type { Result } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import type { ContentsLine, Goal } from "../content/book-content.ts";
import { nest } from "../epub/contents-files.ts";
import { languageOf, titleOf } from "../epub/package-file.ts";
import { createStyleShelf } from "../epub/style-shelf.ts";
import { toBase64 } from "../pictures/base64.ts";
import { type BookElement, element } from "../tree/node.ts";
import { type AddressWriters, escapeXml, writeXhtml } from "../tree/write-xhtml.ts";
import { namesIn, type PlacedPicture, type Writer, type Writing } from "../wishes.ts";

const OURS =
  "body{max-width:40em;margin:2em auto;padding:0 1em;line-height:1.5}img{max-width:100%;height:auto}section{margin-top:3em}";

/** An id is there once in a chapter, and has to be there once in the page. */
const idOf = ({ chapter, id }: Goal): string =>
  `c${String(chapter)}${id === undefined ? "" : `-${id}`}`;

/** Writes the page. */
export const writeHtml: Writer = async (writing): Promise<Result<Blob>> => {
  const { content, wishes, pictures, onChapter, signal } = writing;
  const [title, language] = [escapeXml(titleOf(content.about)), languageOf(content.about)];
  const addresses = new Map<string, string>();
  const keep = ({ file, mediaType, bytes }: PlacedPicture): void => {
    addresses.set(file, `data:${mediaType};base64,${toBase64(bytes)}`);
  };
  const writers = addressesOf(writing, addresses);
  const sheets = createStyleShelf();
  const styles: string[] = [];
  const chapters: BlobPart[] = [];
  const cover = content.beginsWithPicture ? undefined : content.cover;
  const failure = cover === undefined ? undefined : await pictures.prepare([cover], keep);
  if (failure !== undefined) return { ok: false, error: failure };
  if (cover !== undefined) {
    chapters.push(writeXhtml([coverOf(cover, wishes.labels.cover)], writers));
  }
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await content.loadChapter(chapter);
    if (!read.ok) return read;
    const { body } = read.value;
    const lost = await pictures.prepare(namesIn(body), keep);
    if (lost !== undefined) return { ok: false, error: lost };
    await sheets.place(read.value.styles, (_, style) => {
      // An end tag in a style would end it for the browser too.
      styles.push(style.replaceAll("</", String.raw`<\/`));
      return Promise.resolve();
    });
    chapters.push(writeXhtml([{ ...withOwnIds(body, chapter), name: "section" }], writers), "\n");
    onChapter(chapter + 1);
  }
  const head =
    `<!DOCTYPE html>\n<html lang="${language}">\n<head><meta charset="UTF-8">` +
    `<meta name="viewport" content="width=device-width"><title>${title}</title>` +
    `<style>${styles.join("\n")}\n${OURS}</style></head>\n<body>\n<h1>${title}</h1>\n` +
    `<p>${escapeXml(content.about.authors.join(", "))}</p>\n`;
  const lines = writeLines(content.contents, wishes.labels.contents);
  const file = new Blob(
    [
      head,
      ...chapters.slice(0, cover === undefined ? 0 : 1),
      lines,
      ...chapters.slice(cover === undefined ? 0 : 1),
      "</body></html>",
    ],
    {
      type: TARGET_FORMATS.html.mediaType,
    },
  );
  return { ok: true, value: file };
};

const coverOf = (name: string, alt: string): BookElement =>
  element("p", [
    element(
      "img",
      [],
      new Map([
        ["data-picture", name],
        ["alt", alt],
      ]),
    ),
  ]);

function writeLines(lines: readonly ContentsLine[], title: string): string {
  if (lines.length === 0) return "";
  const list = nest(lines, {
    open: "<ul>",
    close: "</ul>",
    line: (line) => `<li><a href="#${escapeXml(idOf(line))}">${escapeXml(line.title)}</a>`,
    end: "</li>",
  });
  return `<nav><h2>${escapeXml(title)}</h2>${list}</nav>\n`;
}

function addressesOf(
  { content, pictures }: Writing,
  addresses: ReadonlyMap<string, string>,
): AddressWriters {
  return {
    picture: (name) => {
      const src = addresses.get(pictures.find(name)?.file ?? "");
      return src === undefined ? {} : { src };
    },
    link: (name) => {
      const goal = content.goalOf(name);
      return goal ? { href: `#${idOf(goal)}` } : {};
    },
  };
}

function withOwnIds(node: BookElement, chapter: number, isRoot = true): BookElement {
  const id = isRoot ? undefined : node.attributes.get("id");
  const isNamed = isRoot || id !== undefined;
  return {
    ...node,
    attributes: isNamed
      ? new Map([...node.attributes, ["id", idOf({ chapter, id })] as const])
      : node.attributes,
    content: node.content.map((inside) =>
      typeof inside === "string" ? inside : withOwnIds(inside, chapter, false),
    ),
  };
}
