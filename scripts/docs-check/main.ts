// The documentation check, `pnpm docs:check`: do the documents, the cards and the comments say what is there?
//
// The rules stand in rules.ts; how one is written, and the reading of the files, is shared with the structure check.
// What another command holds, such as a stale generated document, is listed in docs/PLAN.md §7.3.
//
// Usage: node scripts/docs-check/main.ts   (at the root of the repository)
import { endWith } from "../shared/expected-failure.ts";
import { listPaths, readTexts } from "../structure/files-on-disk.ts";
import { runRules } from "../structure/report.ts";
import { readRepository } from "../structure/repository.ts";
import { readDocumentation } from "./documentation.ts";
import { RULES } from "./rules.ts";

const ROOT = process.cwd();

try {
  const repository = readRepository(readTexts(ROOT));
  const documentation = readDocumentation(repository, listPaths(ROOT));
  const { text, hasFailed } = runRules({
    command: "docs:check",
    subject: documentation,
    rules: RULES,
    fileCount: documentation.prose.size,
  });
  process.stdout.write(text);
  if (hasFailed) process.exitCode = 1;
} catch (error) {
  endWith(error);
}
