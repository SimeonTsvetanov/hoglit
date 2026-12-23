// What a rule is, of the structure check and of the documentation check. A new rule is one constant of this type and
// one line in the rules.ts of its command.
import type { Repository, ResolvedImport, SourceFile } from "./repository.ts";

/** One thing that is wrong. */
export interface Finding {
  /** What the report prints: where it is, what is wrong there and what to do. */
  readonly text: string;
  /** The file, when the finding is about the whole of it. Only such a finding can wait for a task (`awaited`). */
  readonly file?: string;
}

/**
 * One rule: a name for the report, and the search itself. Every finding fails the check: a warning that nobody has to
 * act on is soon a list that nobody reads.
 *
 * @typeParam Subject - What the rule looks at.
 */
export interface Rule<Subject = Repository> {
  readonly name: string;
  readonly find: (subject: Subject) => readonly Finding[];
}

/** Returns a finding about a whole file. The problem goes on after the path: `is in no module. Move it …`. */
export function describeFile(file: string, problem: string): Finding {
  return { file, text: `${file} ${problem}` };
}

/** Says what is wrong with one import, or `undefined` when it is fine. */
export type ImportJudge = (
  imported: ResolvedImport,
  from: SourceFile,
  repository: Repository,
) => string | undefined;

/** Makes the search of a rule out of a judge that looks at one import at a time. */
export function judgeEveryImport(judge: ImportJudge): Rule["find"] {
  return (repository) =>
    repository.sources.flatMap((from) =>
      from.imports.flatMap((imported) => {
        const problem = judge(imported, from, repository);
        const { line } = imported;
        return problem === undefined
          ? []
          : [{ text: `${from.path}:${String(line)} imports ${nameOf(imported)}: ${problem}` }];
      }),
    );
}

/** Returns the path an import of our own code reaches: the source file, or for data the place that was named. */
export function reachedPath({ target, file }: ResolvedImport): string | undefined {
  return target.kind === "ours" ? (file ?? target.path) : undefined;
}

/** Says whether a file is a test outside the layers, for example a flow through the whole app: it may import anything. */
export function isFreeTest({ isTest, layer }: SourceFile): boolean {
  return isTest && layer === undefined;
}

/** An address stands in quotes, as in the file. A computed one is code, not an address. */
function nameOf({ form, specifier }: ResolvedImport): string {
  return form === "computed" ? specifier : `"${specifier}"`;
}
