// What a rule of the structure check is. A new rule is one constant of this type and one line in rules.ts.
import type { Repository, ResolvedImport, SourceFile } from "./repository.ts";

/** One rule: a name for the report, how serious a finding is, and the search itself. */
export interface Rule {
  readonly name: string;
  /** `FAIL` makes the command fail. `WARN` is only printed, until T-05 lets a warning fail too. */
  readonly level: "FAIL" | "WARN";
  /** Returns one sentence per finding: the place, what is wrong there, and what to do. */
  readonly find: (repository: Repository) => readonly string[];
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
          : [`${from.path}:${String(line)} imports ${nameOf(imported)}: ${problem}`];
      }),
    );
}

/** Says whether a file is a test outside the layers, for example a flow through the whole app: it may import anything. */
export function isFreeTest({ isTest, layer }: SourceFile): boolean {
  return isTest && layer === undefined;
}

/** An address stands in quotes, as in the file. A computed one is code, not an address. */
function nameOf({ form, specifier }: ResolvedImport): string {
  return form === "computed" ? specifier : `"${specifier}"`;
}
