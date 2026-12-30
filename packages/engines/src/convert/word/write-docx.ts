// Writes a book as a Word document that can be read and changed: real headings, so that Word shows the contents beside the text.
import type { Result } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import { loadBlocks } from "../blocks/load-blocks.ts";
import { languageOf, titleOf } from "../epub/package-file.ts";
import { collectFiles } from "../pack-files.ts";
import { namesInBlocks, type PlacedPicture, type Writer } from "../wishes.ts";
import {
  PAGE,
  RELATIONS,
  ROOT_RELATIONS,
  WORD,
  writeCore,
  writeRelations,
  writeStyles,
  writeTypes,
} from "./word-files.ts";
import { createWordText, relationOf } from "./word-text.ts";

const END =
  `<w:sectPr><w:pgSz w:w="${String(PAGE.width)}" w:h="${String(PAGE.height)}"/>` +
  `<w:pgMar w:top="${String(PAGE.edge)}" w:right="${String(PAGE.edge)}" w:bottom="${String(PAGE.edge)}" ` +
  `w:left="${String(PAGE.edge)}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;

/** Writes a DOCX. */
export const writeDocx: Writer = async (writing): Promise<Result<Blob>> => {
  const { content, pictures, wishes, onChapter, signal } = writing;
  const files = collectFiles();
  const media: { readonly id: string; readonly file: string }[] = [];
  const types = new Map<string, string>();
  const keep = ({ file, mediaType, bytes }: PlacedPicture): void => {
    files.add(`word/media/${file}`, bytes);
    media.push({ id: relationOf(file), file });
    types.set(file.replace(/^.*\./, ""), mediaType);
  };
  const text = createWordText({ findPicture: pictures.find, goalOf: content.goalOf });
  const cover = content.beginsWithPicture ? undefined : content.cover;
  const failure = cover === undefined ? undefined : await pictures.prepare([cover], keep);
  if (failure !== undefined) return { ok: false, error: failure };
  const parts = [
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`,
    `<w:document xmlns:w="${WORD}" xmlns:r="${RELATIONS}"><w:body>`,
    cover === undefined ? "" : text.page(cover),
  ];
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await loadBlocks(content, chapter, { mayAddTitles: true });
    if (!read.ok) return read;
    const lost = await pictures.prepare(namesInBlocks(read.value), keep);
    if (lost !== undefined) return { ok: false, error: lost };
    parts.push(text.beginChapter(chapter, chapter === 0 && cover === undefined));
    parts.push(...read.value.map((block) => text.block(block, chapter)));
    onChapter(chapter + 1);
  }
  parts.push(END);
  const [title, language] = [titleOf(content.about), languageOf(content.about)];
  const about = { title, language, authors: content.about.authors, madeAt: wishes.made.at };
  await files.addText("[Content_Types].xml", writeTypes(types));
  await files.addText("_rels/.rels", ROOT_RELATIONS);
  await files.addText("docProps/core.xml", writeCore(about));
  await files.addText("word/styles.xml", writeStyles(language));
  await files.addText("word/_rels/document.xml.rels", writeRelations(media));
  await files.addText("word/document.xml", parts.join(""));
  return { ok: true, value: files.finish(TARGET_FORMATS.docx.mediaType) };
};
