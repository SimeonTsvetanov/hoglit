// Writes the pages of a comic as a CBZ: a ZIP of pictures that are read by their names.
import type { Result } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import { languageOf, titleOf } from "../epub/package-file.ts";
import { collectFiles } from "../pack-files.ts";
import { escapeXml } from "../tree/write-xhtml.ts";
import { namesIn, type Writer, type Writing } from "../wishes.ts";

/** Writes a CBZ. */
export const writeCbz: Writer = async (writing): Promise<Result<Blob>> => {
  const { content, pictures, onChapter, signal } = writing;
  const files = collectFiles();
  await files.addText("ComicInfo.xml", writeInfo(writing));
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await content.loadChapter(chapter);
    if (!read.ok) return read;
    const failure = await pictures.prepare(namesIn(read.value.body), ({ file, bytes }) => {
      files.add(file, bytes);
    });
    if (failure !== undefined) return { ok: false, error: failure };
    onChapter(chapter + 1);
  }
  return { ok: true, value: files.finish(TARGET_FORMATS.cbz.mediaType) };
};

/** What programs for comics read about one. */
function writeInfo({ content }: Writing): string {
  const { about, chapterCount, direction } = content;
  const lines: readonly (readonly [string, string | undefined])[] = [
    ["Title", titleOf(about)],
    ["Series", about.series?.name],
    ["Number", about.series?.number?.toString()],
    ["Writer", about.authors.join(", ") || undefined],
    ["PageCount", String(chapterCount)],
    ["LanguageISO", about.language === undefined ? undefined : languageOf(about)],
    ["Manga", direction === "rtl" ? "YesAndRightToLeft" : undefined],
  ];
  const written = lines.flatMap(([name, value]) =>
    value === undefined ? [] : [`<${name}>${escapeXml(value)}</${name}>`],
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<ComicInfo>${written.join("")}</ComicInfo>`;
}
