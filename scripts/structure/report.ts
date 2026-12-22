// Runs the rules and writes the report: one line per rule that holds, one line per finding.
import type { Repository } from "./repository.ts";
import type { Rule } from "./rule.ts";

/** The outcome of one run. */
export interface Report {
  /** What to print, ending with a line of totals. */
  readonly text: string;
  /** Whether any finding is a `FAIL`. */
  readonly hasFailed: boolean;
}

/** Checks a repository against rules. */
export function checkStructure(repository: Repository, rules: readonly Rule[]): Report {
  const results = rules.map((rule) => ({ rule, findings: rule.find(repository) }));
  const count = (level: Rule["level"]): number =>
    results
      .filter(({ rule }) => rule.level === level)
      .reduce((sum, { findings }) => sum + findings.length, 0);
  const lines = results.flatMap(({ rule: { name, level }, findings }) =>
    findings.length === 0
      ? [`PASS  ${name}`]
      : findings.map((finding) => `${level}  ${name} — ${finding}`),
  );
  const totals =
    `structure: ${String(rules.length)} rules, ${String(repository.sources.length)} files, ` +
    `${String(count("FAIL"))} FAIL, ${String(count("WARN"))} WARN`;
  return { text: [...lines, "", totals, ""].join("\n"), hasFailed: count("FAIL") > 0 };
}
