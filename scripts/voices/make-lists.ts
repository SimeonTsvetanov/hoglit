// Makes the one file of lists that the narrator reads (packages/engines/src/narrator/lists.ts) out of those of the original.
import { gunzipSync } from "node:zlib";
import { LIST_BREAK, type LIST_NAMES } from "@app/engines/narrator/lists";

/** A list of the original: its file, and how it is written there. */
interface ListSource {
  readonly name: (typeof LIST_NAMES)[number];
  readonly file: string;
  /** `lines`: as it is, because the numbers of the lines count. `pairs`: a word and what is said. `words`: only words. */
  readonly form: "lines" | "pairs" | "words";
}

/** In the order of {@link LIST_NAMES}. */
export const LIST_SOURCES: readonly ListSource[] = [
  { name: "pieces", file: "vocab.txt", form: "lines" },
  { name: "capitals", file: "acronyms_bg.tsv", form: "pairs" },
  { name: "latinCapitals", file: "acronyms_latin.tsv", form: "pairs" },
  { name: "english", file: "en_bg.tsv.gz", form: "pairs" },
  { name: "severalStresses", file: "multi_stress.tsv", form: "pairs" },
  { name: "endsInSchwa", file: "schwa_final.txt", form: "words" },
  { name: "endsInSchwaBehindDa", file: "schwa_held.txt", form: "words" },
];

/** Drops the remarks, and the columns behind the second one, which say where a pair comes from. */
const keepPairs = (text: string): string =>
  text
    .split("\n")
    .filter((line) => line.includes("\t") && !line.startsWith("#"))
    .map((line) => line.split("\t").slice(0, 2).join("\t"))
    .join("\n");

/**
 * Returns the text of the file.
 *
 * @param readFile - Gives a file of the original by its name.
 */
export function makeLists(readFile: (name: string) => Buffer): string {
  return LIST_SOURCES.map(({ file, form }) => {
    const bytes = readFile(file);
    const text = (file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("utf8");
    if (form === "lines") return text;
    return form === "pairs" ? keepPairs(text) : text.split(/\s+/).filter(Boolean).join("\n");
  }).join(LIST_BREAK);
}
