// The repository as the rules about documentation see it: what is there, and what people wrote about it.
import { posix } from "node:path";
import { isCopiedLibraryFile } from "../shared/copied-library.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { FileTexts, Repository } from "../structure/repository.ts";
import type { Finding, Rule } from "../structure/rule.ts";
import { readProse } from "./prose.ts";

/** The plan for the code, with the tasks of stage 0. */
export const PLAN = "docs/PLAN.md";
/** The task list of a wave has a document of its own, so a new wave needs no change here. */
const WAVE_LIST = /^docs\/WAVE-\d+\.md$/;
/** The source of a pattern for the id of a task: `T-14` of stage 0, `W1-05` of wave 1. */
export const TASK_ID = String.raw`(?:T|W\d+)-\d+`;
/** The list of decisions. */
export const DECISIONS = "docs/DECISIONS.md";

/**
 * Documents whose entries speak about their day and are never rewritten. A file or a section they name may be gone
 * since, so what they say is not compared with the repository of today.
 */
const HISTORY: readonly string[] = [DECISIONS, "LEARNINGS.md"];

/**
 * The source of a pattern for what may stand between the name of a document and what is cited of it: its ending, also
 * at the end of a link, then what closes a text in backticks, in *italics* or in **bold**.
 */
export const AFTER_DOCUMENT_NAME = "(?:\\.md\\)?)?`?\\*{0,2}";

/** Everything a rule of this command may ask about. */
export interface Documentation {
  readonly repository: Repository;
  /** Every file, and every folder that holds one. */
  readonly paths: ReadonlySet<string>;
  /** What people wrote in each file: path → {@link readProse}. Those of a copied library speak of another repository. */
  readonly prose: FileTexts;
}

/** A rule of the documentation check. */
export type DocsRule = Rule<Documentation>;

/**
 * Puts together what the rules look at.
 *
 * @param files - The path of every file from the root, also of those whose text is not read.
 * @throws {@link ExpectedFailure} when the plan or the list of decisions is missing: without them nothing that cites one
 * could be judged.
 */
export function readDocumentation(repository: Repository, files: readonly string[]): Documentation {
  const { texts } = repository;
  for (const path of [PLAN, DECISIONS]) {
    if (!texts.has(path)) {
      throw new ExpectedFailure(
        `there is no ${path}, which other files cite: bring it back from git, or change its name in ` +
          "scripts/docs-check/documentation.ts",
      );
    }
  }
  return {
    repository,
    paths: new Set(files.flatMap(listWithFolders)),
    prose: new Map(
      [...texts]
        .filter(([path]) => !isCopiedLibraryFile(path))
        .map(([path, text]) => [path, readProse(path, text)]),
    ),
  };
}

/** Returns the prose that has to be true today: everything but the {@link HISTORY}. */
export function proseOfToday({ prose }: Documentation): FileTexts {
  return new Map([...prose].filter(([path]) => !HISTORY.includes(path)));
}

/** Returns every task list, one below the other: {@link PLAN}, and the list of each wave that has one. */
export function joinTaskLists(texts: FileTexts): string {
  return [...texts]
    .filter(([path]) => path === PLAN || WAVE_LIST.test(path))
    .map(([, text]) => text)
    .join("\n");
}

/** Returns a path and every folder above it: "a/b/c.ts" → "a/b/c.ts", "a/b", "a". */
export function listWithFolders(path: string): readonly string[] {
  const folder = posix.dirname(path);
  // Only "." and "/" are their own folder. "/" is met too: the plan also writes addresses of the site, such as "/bg/".
  return folder === path ? [] : [path, ...listWithFolders(folder)];
}

/** Where something is wrong, and what. */
export interface Place {
  readonly path: string;
  /** The text of the file, or its prose, which has the same lines: it tells in which line the place is. */
  readonly text: string;
  /** The position in {@link Place.text}. */
  readonly index: number;
  /** What the report prints after the place: `is missing. Write it.` */
  readonly problem: string;
}

/** Returns the finding for a place in a file, with the number of its line. */
export function describePlace({ path, text, index, problem }: Place): Finding {
  const line = text.slice(0, index).split("\n").length;
  return { text: `${path}:${String(line)} ${problem}` };
}

/**
 * Returns the source of a pattern for one citation or several in a row: `§3, §4 and §8`, "2026-12-22 or 2026-12-23".
 *
 * @param citation - The source of the pattern for one of them, without a named group.
 */
export function listPattern(citation: string): string {
  return String.raw`${citation}(?:(?:\s*[,;/–-]|,?\s+(?:and|or|to))?\s*${citation})*`;
}

/**
 * Returns a finding for everything that is wrong with the matches of a pattern.
 *
 * @param prose - Where to look, by the path of the file.
 * @param judge - Returns what is wrong with one match; an empty list when it is fine.
 */
export function findInProse(
  prose: FileTexts,
  pattern: RegExp,
  judge: (match: RegExpExecArray, path: string) => readonly string[],
): readonly Finding[] {
  return [...prose].flatMap(([path, text]) =>
    [...text.matchAll(pattern)].flatMap((match) =>
      judge(match, path).map((problem) =>
        describePlace({ path, text, index: match.index, problem }),
      ),
    ),
  );
}
