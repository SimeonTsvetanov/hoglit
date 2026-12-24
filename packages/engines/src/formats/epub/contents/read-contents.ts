// The contents of an EPUB and the pages of its printed form, as the file writes them: in a page of HTML (EPUB 3), or in the
// XML file "toc.ncx" (EPUB 2). Many books bring both, for old and new readers.
import {
  attributeOf,
  attributesOf,
  elementsIn,
  type MarkupElement,
  textOf,
} from "../markup/markup.ts";
import { type BookAddress, resolveAddress } from "../paths.ts";

/** One line of a list: a title, or the number of a printed page. */
export interface ContentsLine {
  readonly title: string;
  /** How deep it is nested, from 0. */
  readonly depth: number;
  /** Missing when the line leads nowhere, such as the name of a part above its chapters, or out of the book. */
  readonly address: BookAddress | undefined;
}

/** The two lists of a book. Each is empty when the file has none. */
export interface BookLists {
  readonly contents: readonly ContentsLine[];
  readonly printedPages: readonly ContentsLine[];
}

/** Reads the lists of an EPUB 3. */
export function readNavigation(page: MarkupElement, path: string): BookLists {
  const lists = elementsIn(page, "nav");
  const listOf = (type: string): readonly ContentsLine[] => {
    const list = lists.find((nav) => isOfType(nav, type));
    return list === undefined ? [] : readList(list, path);
  };
  return { contents: listOf("toc"), printedPages: listOf("page-list") };
}

/** Says whether a list is of a kind: `epub:type="toc"`, or `role="doc-toc"` as programs without EPUB in mind write it. */
function isOfType(nav: MarkupElement, type: string): boolean {
  const role = `doc-${type.replace("-", "")}`;
  return [...attributesOf(nav)].some(
    ({ name, value }) =>
      (name === "type" && value.split(/\s+/).includes(type)) || (name === "role" && value === role),
  );
}

/** Reads the lines of a list, `ol` in `li` in `ol`. It calls itself, and `readHtml` makes no tree deeper than a hundred. */
function readList(list: MarkupElement, path: string, depth = 0): readonly ContentsLine[] {
  return elementsIn(list, "ol", ["ol"])
    .flatMap((lines) => elementsIn(lines, "li", ["li"]))
    .flatMap((line) => {
      const [link] = elementsIn(line, "a", ["ol"]);
      const title = tidyTitle(textOf(link ?? line, ["ol"]));
      const address = link && attributeOf(link, "href");
      return [makeLine(title, depth, address, path), ...readList(line, path, depth + 1)];
    });
}

/** Reads the lists of an EPUB 2. */
export function readNcx(ncx: MarkupElement, path: string): BookLists {
  const [map] = elementsIn(ncx, "navMap");
  const [pages] = elementsIn(ncx, "pageList");
  return {
    contents: map === undefined ? [] : readPoints(map, "navPoint", path),
    printedPages: pages === undefined ? [] : readPoints(pages, "pageTarget", path),
  };
}

/** Reads the points of a list, one in another. It calls itself, and `readMarkup` makes no tree deeper than a hundred. */
function readPoints(
  list: MarkupElement,
  name: string,
  path: string,
  depth = 0,
): readonly ContentsLine[] {
  return elementsIn(list, name, [name]).flatMap((point) => {
    const [label] = elementsIn(point, "navLabel", [name]);
    const [content] = elementsIn(point, "content", [name]);
    const title = label === undefined ? "" : tidyTitle(textOf(label));
    const address = content && attributeOf(content, "src");
    return [makeLine(title, depth, address, path), ...readPoints(point, name, path, depth + 1)];
  });
}

function makeLine(
  title: string,
  depth: number,
  address: string | undefined,
  path: string,
): ContentsLine {
  return {
    title,
    depth,
    address: address === undefined ? undefined : resolveAddress(path, address),
  };
}

/** The file breaks a long title over several lines, which a browser would show as one. */
function tidyTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim();
}
