// What an EPUB says about itself: title, authors, language, series. It is given as it stands in the file; `core.library`
// makes it fit to be shown.
import type { Publication } from "@app/core/contracts";
import { attributeOf, elementsIn, type MarkupElement, textOf } from "@app/engines/books";

/** The part of a publication that this file finds. */
export type EpubDescription = Pick<Publication, "title" | "authors" | "language" | "series">;

/**
 * What EPUB 3 says about another line of the metadata: `<meta refines="#author-1" property="role">aut</meta>`. By the id of
 * that line, and then by property, which can be said more than once: somebody can write a book and draw its pictures.
 */
type Refinements = ReadonlyMap<string, ReadonlyMap<string, readonly string[]>>;

/** The metadata of a book, as the questions below need it. */
interface Metadata {
  readonly element: MarkupElement;
  readonly metas: readonly MarkupElement[];
  readonly refinements: Refinements;
}

/** The lines that this file reads. */
const LINES = ["title", "creator", "language", "meta"];

/**
 * Returns the text of one line. What stands in a line inside it belongs to that one alone; else a hostile file with a
 * hundred lines inside each other would give the same long text a hundred times.
 */
function textOfLine(line: MarkupElement): string {
  return textOf(line, LINES);
}

/** Finds how a book describes itself, in the way of EPUB 3, of EPUB 2, or of calibre. */
export function describeEpub(metadata: MarkupElement): EpubDescription {
  const metas = elementsIn(metadata, "meta");
  const all: Metadata = { element: metadata, metas, refinements: collectRefinements(metas) };
  const [language] = linesOf(all, "language");
  return {
    title: findTitle(all),
    authors: findAuthors(all),
    language: language === undefined ? undefined : textOfLine(language).trim(),
    series: findCollection(all) ?? findCalibreSeries(all),
  };
}

function collectRefinements(metas: readonly MarkupElement[]): Refinements {
  const refinements = new Map<string, Map<string, string[]>>();
  for (const meta of metas) {
    const id = attributeOf(meta, "refines")?.replace(/^#/, "");
    const property = attributeOf(meta, "property");
    if (id === undefined || property === undefined) continue;
    const own = refinements.get(id) ?? new Map<string, string[]>();
    const values = own.get(property) ?? [];
    values.push(textOfLine(meta).trim());
    refinements.set(id, own.set(property, values));
  }
  return refinements;
}

/** Returns the lines of one kind, such as every `<dc:creator>`, without the empty ones. */
function linesOf({ element }: Metadata, name: string): readonly MarkupElement[] {
  return elementsIn(element, name).filter((line) => textOfLine(line).trim() !== "");
}

/** Returns every value of one property that EPUB 3 gives to a line, in the order of the file. */
function refinementsOf(
  { refinements }: Metadata,
  line: MarkupElement,
  property: string,
): readonly string[] {
  return refinements.get(attributeOf(line, "id") ?? "")?.get(property) ?? [];
}

/** The main title, when the file says which one is it: a subtitle can stand in front. */
function findTitle(metadata: Metadata): string {
  const titles = linesOf(metadata, "title");
  const main = titles.find((title) => refinementsOf(metadata, title, "title-type")[0] === "main");
  const title = main ?? titles[0];
  return title === undefined ? "" : textOfLine(title);
}

/**
 * Those who wrote the book: an illustrator or a translator is named in the same way, with another role. When nobody is
 * said to have written it, all are given, because an edited book has only its editors.
 */
function findAuthors(metadata: Metadata): readonly string[] {
  const creators = linesOf(metadata, "creator");
  const authors = creators.filter((creator) => {
    const roles = rolesOf(metadata, creator);
    return roles.length === 0 || roles.includes("aut");
  });
  return (authors.length > 0 ? authors : creators).map((author) => textOfLine(author));
}

/** Returns what somebody did for the book, as EPUB 3 and EPUB 2 say it: "aut" wrote it, "ill" drew its pictures. */
function rolesOf(metadata: Metadata, creator: MarkupElement): readonly string[] {
  return [...refinementsOf(metadata, creator, "role"), attributeOf(creator, "role") ?? ""]
    .map((role) => role.trim().toLowerCase())
    .filter((role) => role !== "");
}

/** The series in the way of EPUB 3. A collection can also be the works of an author, which is no series. */
function findCollection(metadata: Metadata): EpubDescription["series"] {
  const collection = metadata.metas.find(
    (meta) =>
      attributeOf(meta, "property") === "belongs-to-collection" &&
      refinementsOf(metadata, meta, "collection-type")[0] === "series",
  );
  if (collection === undefined) return undefined;
  const [position] = refinementsOf(metadata, collection, "group-position");
  return makeSeries(textOfLine(collection), position);
}

/**
 * The series as calibre writes it into an EPUB 2, which has no way of its own. Into an EPUB 3 calibre writes a collection;
 * where both stand, these lines are left from an older version of the file, so they are asked second.
 */
function findCalibreSeries({ metas }: Metadata): EpubDescription["series"] {
  const contentOf = (name: string): string | undefined => {
    const meta = metas.find((one) => attributeOf(one, "name") === name);
    return meta === undefined ? undefined : attributeOf(meta, "content");
  };
  return makeSeries(contentOf("calibre:series") ?? "", contentOf("calibre:series_index"));
}

/** A number in an order of numbers, such as "2" or "1.5". The standard also allows "2.2.1", which has no place in one. */
const POSITION = /^\d+(?:\.\d+)?$/;

function makeSeries(name: string, position = ""): EpubDescription["series"] {
  if (name.trim() === "") return undefined;
  const written = position.trim();
  return { name, number: POSITION.test(written) ? Number(written) : undefined };
}
