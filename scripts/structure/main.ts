// The structure check, `pnpm structure`: do the imports of the repository keep to the six layers and to the doors of
// the modules?
//
// It started as structure-check.mjs of the forge (simeonts-microapp-forge, engineering → structure §8), read on
// 2026-12-22 at commit 5d22acb, and keeps most of its rules and the shape of its report. Rewritten in TypeScript
// for six layers, package doors, modules and the TypeScript parser. What was left out, what differs and why: docs/STACK.md,
// "The structure check".
//
// Usage: node scripts/structure/main.ts   (at the root of the repository)
import { endWith } from "../shared/expected-failure.ts";
import { readTexts } from "./files-on-disk.ts";
import { checkStructure } from "./report.ts";
import { readRepository } from "./repository.ts";
import { RULES } from "./rules.ts";

try {
  const { text, hasFailed } = checkStructure(readRepository(readTexts(process.cwd())), RULES);
  process.stdout.write(text);
  if (hasFailed) process.exitCode = 1;
} catch (error) {
  endWith(error);
}
