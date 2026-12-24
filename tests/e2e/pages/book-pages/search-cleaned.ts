// Cleans chapters as engine.pages does, for the specs that look at what is left and not at the page.
import type { ChapterDocument } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import {
  cleanChapter,
  type CleanChapter,
} from "../../../../packages/engines/src/pages/cleaning/clean-chapter.ts";
import { openSample } from "./open-sample.ts";
import type { SampleFiles } from "./sample-files.ts";

/** Chapters of a sample, by their paths. */
interface Chapters {
  readonly files: SampleFiles;
  readonly chapters: readonly string[];
}

/** What is left of a chapter, in a form that can leave the browser. */
interface Cleaned extends Pick<CleanChapter, "root" | "styles"> {
  /** The names of the attributes of the body. */
  readonly bodyAttributes: readonly string[];
  readonly html: string;
  /** The styles that the book wrote on single elements. */
  readonly ownStyles: readonly string[];
}

/** Cleans a chapter, and returns what is left. */
export function clean(chapter: ChapterDocument): Cleaned {
  const { root, body, ownStyles, styles } = cleanChapter(chapter);
  return {
    root,
    bodyAttributes: [...body.attributes].map(({ name }) => name),
    html: body.getHTML(),
    ownStyles: [...ownStyles.values()],
    styles,
  };
}

/** Returns the paths of the chapters in which the cleaning changed a letter of the text. */
export async function findChangedTexts({ files, chapters }: Chapters): Promise<readonly string[]> {
  const publication = openSample(files, chapters);
  const changed: string[] = [];
  for (const [index, path] of chapters.entries()) {
    const chapter = valueOf(await publication.loadChapter(index), path);
    const before = new DOMParser().parseFromString(chapter.html, "text/html").body.textContent;
    if (cleanChapter(chapter).body.textContent !== before) changed.push(path);
  }
  return changed;
}

/** Names that run something or lead out, by our own eyes: the lists of the cleaning would find their own mistakes right. */
const BAD_ELEMENT =
  /^(script|style|iframe|frame|object|embed|link|meta|base|form|use|set|animate)$/i;
const BAD_ATTRIBUTE = /^on|href|src|style|action|background|ping|poster|^data$|^name$/i;

/** Cleans a text and returns what is left in it of {@link BAD_ELEMENT}, {@link BAD_ATTRIBUTE} and outside addresses. */
export function cleanAndSearch(html: string): readonly string[] {
  const { body } = cleanChapter({ html, styles: [] });
  return [body, ...body.querySelectorAll("*")].flatMap(({ localName, attributes }) => {
    const bad = [...attributes].filter(
      ({ name, value }) => BAD_ATTRIBUTE.test(name) || value.includes("url(https"),
    );
    return [...(BAD_ELEMENT.test(localName) ? [localName] : []), ...bad.map(({ name }) => name)];
  });
}
