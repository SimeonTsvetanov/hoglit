// Runs the rules of a command and writes its report: the rules that hold, what waits for a task, and what has to be
// repaired now. The documentation check (scripts/docs-check) reports the same way.
import type { AwaitedFinding } from "./config.ts";
import type { Repository } from "./repository.ts";
import type { Finding, Rule } from "./rule.ts";

/** The outcome of one run. */
export interface Report {
  /** What to print, ending with a line of totals. */
  readonly text: string;
  /** Whether anything has to be repaired now. */
  readonly hasFailed: boolean;
}

/** A finding together with the name of the rule that made it. */
interface NamedFinding extends Finding {
  readonly rule: string;
}

/** What one command checks. */
export interface Check<Subject> {
  /** The name of the command, for the line of totals. */
  readonly command: string;
  readonly subject: Subject;
  readonly rules: readonly Rule<Subject>[];
  /** How many files were looked at. */
  readonly fileCount: number;
  /**
   * Findings that a coming task will settle. Each is printed as `WAIT` and fails nothing. One that is no longer there
   * fails, so the list can only hold what is still open.
   */
  readonly awaited?: readonly AwaitedFinding[];
}

/** Checks a repository against the rules of `pnpm structure`. */
export function checkStructure(repository: Repository, rules: readonly Rule[]): Report {
  const { sources, config } = repository;
  return runRules({
    command: "structure",
    subject: repository,
    rules,
    fileCount: sources.length,
    awaited: config.awaited,
  });
}

/** Runs every rule and reports what it finds. */
export function runRules<Subject>({
  command,
  subject,
  rules,
  fileCount,
  awaited = [],
}: Check<Subject>): Report {
  const findings = rules.flatMap((rule) =>
    rule.find(subject).map((finding): NamedFinding => ({ ...finding, rule: rule.name })),
  );
  const waiting = awaited.flatMap((entry) =>
    findings
      .filter((finding) => isAbout(finding, entry))
      .map((finding) => `WAIT  ${describe(finding)} Waits for ${entry.task}.`),
  );
  const settled = awaited.filter((entry) => !findings.some((finding) => isAbout(finding, entry)));
  const failures = [
    ...findings.filter((finding) => !awaited.some((entry) => isAbout(finding, entry))),
    ...settled.map((entry) => explainSettled(entry, rules)),
  ];
  const kept = rules.filter(({ name }) => !findings.some(({ rule }) => rule === name));
  const lines = [
    ...kept.map(({ name }) => `PASS  ${name}`),
    ...waiting,
    ...failures.map((finding) => `FAIL  ${describe(finding)}`),
  ];
  const totals =
    `${command}: ${String(rules.length)} rules, ${String(fileCount)} files, ` +
    `${String(failures.length)} FAIL, ${String(waiting.length)} WAIT`;
  return { text: [...lines, "", totals, ""].join("\n"), hasFailed: failures.length > 0 };
}

function isAbout({ rule, file }: NamedFinding, awaited: AwaitedFinding): boolean {
  return rule === awaited.rule && file === awaited.file;
}

/** Says why an entry of "awaited" matches no finding: its rule is misspelt, its task is done, or it can never wait. */
function explainSettled(
  { rule, file, task }: AwaitedFinding,
  rules: readonly { readonly name: string }[],
): NamedFinding {
  const isKnown = rules.some(({ name }) => name === rule);
  const problem = isKnown
    ? `"${rule}" has no finding about the whole file, and one about an import cannot wait. ` +
      'Remove its line from "awaited" in structure.config.json.'
    : `no rule is called "${rule}". Write the name in "awaited" as the report prints it, like "dead files".`;
  return { rule: "awaited", text: `${file} waits for ${task}, but ${problem}` };
}

function describe({ rule, text }: NamedFinding): string {
  return `${rule} — ${text}`;
}
