// The chapters of an EPUB. This is the half that W1-18 builds (docs/WAVE-1.md): contents, printed pages, headings, styles
// and pictures. Until then a chapter is its bare text, which is safe in itself, so that everything around it can be built
// and tried. Nothing outside this file knows more of a chapter than what `Chapters` says.
import type { ChapterDocument, ChapterLength, Outline, Result } from "@app/core/contracts";
import { countCharacters, countWords, COUNTING_RULE } from "@app/core/text";
import type { Archive } from "./archive.ts";
import { decodeText } from "./markup/decode-text.ts";
import { elementsIn, type MarkupElement, textOf } from "./markup/markup.ts";
import { readMarkup } from "./markup/read-markup.ts";
import type { PackageItem } from "./package-document.ts";

/** The chapters of one book, as `Publication` gives them. */
export interface Chapters {
  readonly count: number;
  readonly countOutline: () => Promise<Result<Outline>>;
  readonly load: (chapter: number) => Promise<Result<ChapterDocument>>;
}

/** What the chapters are read from. */
interface ChapterSource {
  readonly archive: Archive;
  /** The files of the chapters in their reading order, each of which the archive holds. */
  readonly spine: readonly PackageItem[];
  readonly language: string | undefined;
}

/** Makes the chapters of a book. They are read from the archive each time. */
export function createChapters({ archive, spine, language }: ChapterSource): Chapters {
  const readText = async ({ path }: PackageItem): Promise<Result<string>> => {
    const bytes = await archive.read(path);
    if (!bytes.ok) return bytes;
    return { ok: true, value: textOfPage(readMarkup(decodeText(bytes.value))) };
  };
  return {
    count: spine.length,
    countOutline: async () => {
      const chapters: ChapterLength[] = [];
      for (const item of spine) {
        const text = await readText(item);
        if (!text.ok) return text;
        chapters.push({ characters: countCharacters(text.value), words: countWords(text.value) });
      }
      return { ok: true, value: { countingRule: COUNTING_RULE, chapters, contents: [] } };
    },
    load: async (chapter) => {
      const item = spine[chapter];
      if (item === undefined) {
        throw new Error(`The book has ${String(spine.length)} chapters and no ${String(chapter)}.`);
      }
      const text = await readText(item);
      if (!text.ok) return text;
      return { ok: true, value: { html: writePage(text.value, language ?? ""), styles: [] } };
    },
  };
}

/** Returns the text that a reader sees. A drawing, which has no body, has none. */
function textOfPage(page: MarkupElement): string {
  const [body] = elementsIn(page, "body");
  return body === undefined ? "" : textOf(body, ["script", "style"]);
}

function writePage(text: string, language: string): string {
  const page = `<body><p>${writeSigns(text)}</p></body>`;
  return `<!doctype html><html lang="${writeSigns(language)}"><head><title></title></head>${page}</html>`;
}

/** Writes a text so that no sign in it can begin a tag, end a value or stand for another sign. */
function writeSigns(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}
