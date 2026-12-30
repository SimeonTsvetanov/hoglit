// Reads the catalogue of Project Gutenberg: one description for each book, in RDF, all in one stream.
import type { ToldBook } from "./choose.ts";

const END = "</rdf:RDF>";

/** Cuts the stream into the descriptions, and reads those of texts. */
export async function* readCatalogue(stream: AsyncIterable<string>): AsyncGenerator<ToldBook> {
  let kept = "";
  for await (const piece of stream) {
    const parts = (kept + piece).split(END);
    kept = parts.pop() ?? "";
    for (const part of parts) {
      const book = readDescription(part);
      if (book) yield book;
    }
  }
}

/** Reads one description. `undefined` for what is no text, has several languages or comes without a file for readers. */
export function readDescription(rdf: string): ToldBook | undefined {
  const id = Number(/<pgterms:ebook rdf:about="ebooks\/(\d+)"/.exec(rdf)?.[1]);
  const title = /<dcterms:title>([^<]+)</.exec(rdf)?.[1];
  const [language, ...others] = valuesOf(rdf, "language");
  const isText = valuesOf(rdf, "type").includes("Text");
  if (!isText || title === undefined || language === undefined || others.length > 0) {
    return undefined;
  }
  const people = [...rdf.matchAll(/<pgterms:agent [\s\S]*?<\/pgterms:agent>/g)].map(([one]) => one);
  const creator = /<dcterms:creator>[\s\S]*?<pgterms:name>([^<]+)</.exec(rdf)?.[1] ?? "";
  return {
    id,
    title: tidyTitle(readEntities(title)),
    author: turnName(readEntities(creator)),
    deaths: people.map((one) => {
      const year = /<pgterms:deathdate[^>]*>(-?\d+)</.exec(one)?.[1];
      return year === undefined ? undefined : Number(year);
    }),
    language,
    much: Math.round(sizeOfEpub(rdf) / 1024),
    shelves: valuesOf(rdf, "bookshelf"),
    downloads: Number(/<pgterms:downloads[^>]*>(\d+)</.exec(rdf)?.[1] ?? 0),
  };
}

/** Reads what stands inside `<dcterms:language>` and its like. */
function valuesOf(rdf: string, name: string): readonly string[] {
  const elements = rdf.matchAll(new RegExp(`<(\\w+:${name})>([\\s\\S]*?)</\\1>`, "g"));
  return [...elements].flatMap(([, , inside = ""]) => {
    const value = /<rdf:value[^>]*>([^<]+)</.exec(inside)?.[1];
    return value === undefined ? [] : [readEntities(value)];
  });
}

/** The size of the file that `addressOf` in feature.catalogues asks for. */
function sizeOfEpub(rdf: string): number {
  const file = /<pgterms:file rdf:about="[^"]+\.epub3\.images">([\s\S]*?)<\/pgterms:file>/.exec(
    rdf,
  );
  return Number(/<dcterms:extent[^>]*>(\d+)</.exec(file?.[1] ?? "")?.[1] ?? 0);
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function readEntities(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, tens, hexes, name) => {
    if (typeof tens === "string") return String.fromCodePoint(Number(tens));
    if (typeof hexes === "string") return String.fromCodePoint(Number.parseInt(hexes, 16));
    return ENTITIES[String(name)] ?? whole;
  });
}

/** The title alone. A second one stands on the next line, or after the sign with which librarians mark it. */
const tidyTitle = (title: string): string =>
  (title.split(/[\r\n]|\s*:?\s*\$[a-z]\s/, 1)[0] ?? "").replaceAll(/\s+/g, " ").trim();

/** "Austen, Jane" → "Jane Austen"; "Carroll, Lewis (Charles…)" loses what stands in brackets. */
export function turnName(name: string): string {
  const [family = "", first = "", ...rest] = name
    .replaceAll(/\s*\([^)]*\)/g, "")
    .split(",")
    .map((part) => part.trim());
  return [first, family, ...rest].filter((part) => part !== "").join(" ");
}
