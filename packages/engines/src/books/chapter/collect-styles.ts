// The style sheets of a chapter: the files that it names, those that they name, and what stands in the chapter itself.
import type { Result } from "@app/core/contracts";
import { MOST_TEXT_BYTES } from "../archive/limits.ts";
import type { Archive } from "../archive/open-archive.ts";
import { resolveAddress } from "../archive/paths.ts";
import { isDamage } from "../failures.ts";
import { decodeText } from "../markup/decode-text.ts";
import { attributeOf, type MarkupElement, textOf, walk } from "../markup/markup.ts";
import { freeOfAddresses } from "./style-addresses.ts";

/** Styles beyond this many characters are left out. Those of an honest chapter are far smaller; a hostile one names a thousand files. */
const MOST_CHARACTERS = 2_000_000;

/** Where a chapter is and what its files are read from. */
interface StyleSource {
  readonly archive: Archive;
  /** The path of the chapter, where its addresses begin. */
  readonly path: string;
}

/** A style sheet as the book holds it. */
interface FoundSheet {
  readonly css: string;
  /** For which screens it is meant, such as "print": those of its own and of each sheet that brought it. */
  readonly media: readonly string[];
  /** The path of the file in which it stands. */
  readonly path: string;
}

/**
 * Reads the style sheets of a chapter in the order in which they count.
 *
 * @returns Sheets without an address. One that is missing or damaged is left out, because the text can be read without it. A
 * failure only when the file of the book is out of reach.
 */
export async function collectStyles(
  chapter: MarkupElement,
  { archive, path }: StyleSource,
): Promise<Result<readonly string[]>> {
  const sheets: string[] = [];
  /** Each file counts once, so sheets that name each other come to an end. */
  const seen = new Set<string>();
  let characters = 0;
  let outOfReach: Result<never> | undefined;

  const addSheet = async (sheet: FoundSheet): Promise<void> => {
    const { css, imports } = freeOfAddresses(limitToMedia(sheet));
    for (const { address, media } of imports) {
      await addFile(address, [...sheet.media, media], sheet.path);
    }
    characters += css.length;
    if (characters <= MOST_CHARACTERS && css.trim() !== "") sheets.push(css);
  };
  const addFile = async (address: string, media: FoundSheet["media"], from: string) => {
    const file = archive.find(resolveAddress(from, address)?.path ?? "");
    if (file === undefined || seen.has(file) || characters > MOST_CHARACTERS) return;
    seen.add(file);
    const bytes = await archive.read(file, MOST_TEXT_BYTES);
    if (bytes.ok) await addSheet({ css: decodeText(bytes.value), media, path: file });
    else if (!isDamage(bytes.error)) outOfReach = bytes;
  };

  for (const node of walk(chapter)) {
    if (typeof node === "string" || !/^(?:style|link)$/.test(node.name)) continue;
    const media = [attributeOf(node, "media") ?? ""];
    if (node.name === "style") await addSheet({ css: textOf(node), media, path });
    else if (isStyleSheet(node)) await addFile(attributeOf(node, "href") ?? "", media, path);
  }
  return outOfReach ?? { ok: true, value: sheets };
}

/** A sheet that is an "alternate" is one that a reader could choose instead, in browsers of old. */
function isStyleSheet(link: MarkupElement): boolean {
  const relation = attributeOf(link, "rel")?.toLowerCase().split(/\s+/) ?? [];
  return relation.includes("stylesheet") && !relation.includes("alternate");
}

function limitToMedia({ css, media }: FoundSheet): string {
  // One in another, because the screen has to be one that each of them means.
  return media
    .filter((one) => one.trim() !== "")
    .reduceRight((inside, one) => `@media ${one} {\n${inside}\n}`, css);
}
