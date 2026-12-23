// The rules of the shelf. They look at files in memory, so a test can put a wrong sample on a made-up shelf.
import { createHash } from "node:crypto";
import { openFolder, type Files } from "./files.ts";
import { parseRecord } from "./record.ts";
import {
  kindOf,
  listForms,
  RECORD_FILE,
  takeSample,
  UNPACKED_BOOK,
  type SampleKind,
} from "./sample.ts";

/** The most bytes the shelf may take in the repository: every clone carries them for ever. */
const MOST_BYTES = 1_000_000;
/** What may lie in `samples/`: the shelf, our code and papers, and what Git ignores. */
const KNOWN_PLACE =
  /^(shelf\/.+|src\/.+\.ts|README\.md|package\.json|tsconfig\.json|(node_modules|dist|\.tsbuild)\/.+)$/;

/** The names by which tests can ask, each of one folder, under what that folder has to hold. */
export type NameLists = Readonly<Record<SampleKind, readonly string[]>>;

/**
 * Returns a sentence for everything that is wrong on the shelf, each with what to do.
 *
 * @param shelf - Every file of the shelf: `alice/record.json`.
 * @param lists - The names in `names.ts`.
 */
export function findProblems(shelf: Files, lists: NameLists): readonly string[] {
  const folders = new Set([...shelf.keys()].map((path) => path.split("/")[0] ?? path));
  const missing = Object.values(lists)
    .flat()
    .filter((name) => !folders.has(name))
    .map((name) => `${name} is in samples/src/names.ts, but the shelf has no such folder: add it.`);
  return [
    ...judgeSize(shelf),
    ...missing,
    ...[...folders].flatMap((folder) => judgeFolder(folder, shelf, lists)),
  ];
}

/**
 * Returns a sentence for each file that lies beside the shelf, where nobody would ask for its record.
 *
 * @param paths - The path of every file in `samples/`.
 */
export function findStrays(paths: readonly string[]): readonly string[] {
  return paths
    .filter((path) => !KNOWN_PLACE.test(path))
    .map((path) => `samples/${path}: only shelf/ holds samples. Move it there, with a record.`);
}

function judgeSize(shelf: Files): readonly string[] {
  const size = [...shelf.values()].reduce((sum, bytes) => sum + bytes.length, 0);
  if (size <= MOST_BYTES) return [];
  return [
    `The shelf takes ${String(size)} bytes, at most ${String(MOST_BYTES)} are allowed. ` +
      "Take a smaller sample, or make it while the test runs, as oversized.ts does.",
  ];
}

function judgeFolder(folder: string, shelf: Files, lists: NameLists): readonly string[] {
  if (shelf.has(folder)) {
    return [`${folder} lies loose on the shelf: give it a folder of its own, with a record.`];
  }
  const files = openFolder(shelf, folder);
  return [
    ...judgeRecord(files),
    ...judgeSample(files),
    ...judgeName(folder, kindOf(files), lists),
  ].map((problem) => `${folder}: ${problem}`);
}

function judgeRecord(files: Files): readonly string[] {
  const json = files.get(RECORD_FILE);
  if (json === undefined) {
    return [
      `there is no ${RECORD_FILE}, so nobody knows whether we may have it. ` +
        "Write one like those beside it, or take the sample away.",
    ];
  }
  const parsed = parseRecord(new TextDecoder().decode(json));
  if ("mistakes" in parsed) {
    return parsed.mistakes.map((mistake) => `${RECORD_FILE}, ${mistake}.`);
  }
  const sample = takeSample(files);
  if (sample === undefined) return [];
  const actual = createHash("sha256").update(sample).digest("hex");
  if (actual === parsed.record.fingerprint) return [];
  return [
    `the sample is not the one of its ${RECORD_FILE}. When the change is wanted, describe it there and write the ` +
      `fingerprint ${actual}; otherwise bring the old file back.`,
  ];
}

function judgeSample(files: Files): readonly string[] {
  const forms = listForms(files);
  if (forms.length === 0) {
    return ["there is a record and no sample: add the file, or take the record away."];
  }
  if (kindOf(files) === undefined) {
    return [
      `it holds ${forms.join(", ")}. Beside its record a folder holds one of these and nothing else: ` +
        "book.epub, book/, text.txt or marked.txt.",
    ];
  }
  if (files.has(`${UNPACKED_BOOK}/mimetype`)) {
    return [
      `take ${UNPACKED_BOOK}/mimetype out: pack-book.ts writes it, and it would be there twice.`,
    ];
  }
  return [];
}

function judgeName(
  folder: string,
  kind: SampleKind | undefined,
  lists: NameLists,
): readonly string[] {
  if (!Object.values(lists).flat().includes(folder)) {
    return ["no test can ask for it: add its name to samples/src/names.ts."];
  }
  if (kind === undefined || lists[kind].includes(folder)) return [];
  return [
    `samples/src/names.ts lists it under another kind than "${kind}", which it holds: move the name there.`,
  ];
}
