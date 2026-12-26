// `pnpm dictionary:write <folder>` makes the English dictionary of the app out of the files of WordNet. It is run once for each
// version of WordNet, and what it makes is in the repository: nobody else needs those files. Where they come from:
// docs/STACK.md, "The English dictionary".
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describeWords } from "./english/describe-words.ts";
import { readWordNet } from "./english/read-wordnet.ts";
import { makeStarDict } from "./make-dictionary.ts";
import { packZip } from "./pack-book.ts";

const TARGET = join(fileURLToPath(new URL("../..", import.meta.url)), "app/public/dictionaries");
const NAME = "English (WordNet 3.1)";

const folder = process.argv[2];
if (folder === undefined) throw new Error("Name the folder with the files of WordNet.");

const words = describeWords(readWordNet(folder));
const files = makeStarDict(words, { name: NAME, types: "h", packing: "pieces" });
const zip = packZip(new Map(Array.from(files, ([ending, bytes]) => [`english${ending}`, bytes])));
mkdirSync(TARGET, { recursive: true });
writeFileSync(join(TARGET, "english.zip"), zip);
// The build puts it among the licences of the app, under its first line (app/build/licence-texts.ts).
const licence = `WordNet 3.1: WordNet\n\n${readLicence(join(folder, "data.noun"))}\n`;
writeFileSync(join(TARGET, "english.licence.txt"), licence);
process.stdout.write(`dictionary: ${String(words.length)} entries, ${String(zip.length)} bytes\n`);

/** Every file of WordNet begins with its licence, in numbered lines. */
function readLicence(path: string): string {
  const lines = readFileSync(path, "utf8").split("\n");
  const end = lines.findIndex((line) => !line.startsWith("  "));
  return lines
    .slice(0, end)
    .map((line) => line.replace(/^ {2}\d+ ?/, "").trimEnd())
    .join("\n")
    .trim();
}
