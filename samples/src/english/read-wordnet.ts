// Reads the files of WordNet, as they are described in its manual page wndb(5WN): one file of words and one of meanings for each
// part of speech.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The parts of speech, by the ending of their files. Of the adjectives those that belong to another have the letter "s". */
const PARTS = { noun: "noun", verb: "verb", adj: "adjective", adv: "adverb" } as const;

/** One meaning, which several words can share. */
export interface Meaning {
  /** The same for the same meaning: the part of speech and the place in its file. */
  readonly id: string;
  /** Every word that has it, the most common one first. */
  readonly words: readonly string[];
  readonly text: string;
  readonly examples: readonly string[];
}

/** What a word means as one part of speech, the most common meaning first. */
export interface WordUse {
  readonly part: (typeof PARTS)[keyof typeof PARTS];
  readonly meanings: readonly Meaning[];
}

/** Returns what every word means, by the word in small letters. */
export function readWordNet(folder: string): ReadonlyMap<string, readonly WordUse[]> {
  const found = new Map<string, WordUse[]>();
  for (const [ending, part] of Object.entries(PARTS)) {
    const meanings = readMeanings(readFileSync(join(folder, `data.${ending}`), "utf8"), ending);
    for (const line of linesOf(readFileSync(join(folder, `index.${ending}`), "utf8"))) {
      const [word = "", , count = "0", pointers = "0", ...rest] = line.split(" ");
      const places = rest.slice(Number(pointers) + 2, Number(pointers) + 2 + Number(count));
      const uses = found.get(word.replaceAll("_", " ")) ?? [];
      uses.push({ part, meanings: places.map((place) => meaningAt(meanings, place)) });
      found.set(word.replaceAll("_", " "), uses);
    }
  }
  return found;
}

/** The licence stands above the first word, in lines that begin with two spaces. */
function linesOf(file: string): readonly string[] {
  return file.split("\n").filter((line) => line !== "" && !line.startsWith("  "));
}

function meaningAt(meanings: ReadonlyMap<string, Meaning>, place: string): Meaning {
  const found = meanings.get(place);
  if (found === undefined) {
    throw new Error(`WordNet names a meaning at ${place} that is not there.`);
  }
  return found;
}

function readMeanings(file: string, ending: string): ReadonlyMap<string, Meaning> {
  return new Map(
    linesOf(file).map((line) => {
      const [fields = "", gloss = ""] = line.split(" | ");
      const [place = "", , , count = "0", ...rest] = fields.split(" ");
      const words = Array.from({ length: Number.parseInt(count, 16) }, (_, index) =>
        // An adjective can say where it stands: "galore(ip)".
        (rest[index * 2] ?? "").replace(/\([a-z]+\)$/, "").replaceAll("_", " "),
      );
      return [place, { id: `${ending}${place}`, words, ...cutGloss(gloss.trim()) }];
    }),
  );
}

/** The examples stand in quotation marks behind the text: `a small animal; "the rabbit ran"`. */
function cutGloss(gloss: string): Pick<Meaning, "text" | "examples"> {
  const begin = gloss.search(/(^|[;:,]\s*)"/);
  if (begin <= 0) return { text: gloss, examples: [] };
  const examples = [...gloss.slice(begin).matchAll(/"([^"]+)"/g)].map(
    ([, example = ""]) => example,
  );
  return { text: gloss.slice(0, begin).trim(), examples };
}
