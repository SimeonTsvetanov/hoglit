// Every rule of the documentation check, in the order of the report. A rule that is not in this list does not run.
import { cardFacts, cardForm } from "./card-rules.ts";
import { citedDecisions } from "./decision-rule.ts";
import type { DocsRule } from "./documentation.ts";
import { explainedExports } from "./export-rule.ts";
import { glossaryWords } from "./glossary-rule.ts";
import { namedFiles } from "./path-rule.ts";
import { citedSections } from "./section-rule.ts";

/** The rules: about a module and its card, about code, then about what a document or a comment cites. */
export const RULES: readonly DocsRule[] = [
  cardForm,
  cardFacts,
  glossaryWords,
  explainedExports,
  namedFiles,
  citedSections,
  citedDecisions,
];
