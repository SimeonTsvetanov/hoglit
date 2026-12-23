// The rule about decisions and tasks: an id or a date that is cited leads to an entry.
import type { FileTexts } from "../structure/repository.ts";
import type { Finding } from "../structure/rule.ts";
import {
  AFTER_DOCUMENT_NAME,
  DECISIONS,
  findInProse,
  listPattern,
  PLAN,
  type DocsRule,
} from "./documentation.ts";

const DATE = String.raw`\d{4}-\d{2}-\d{2}`;
/** An entry of the list of decisions names itself by its date and, when a task brought it, by that task. */
const BY_DATE_OR_TASK = new RegExp(
  `(?<!\\w)DEC(?:ISIONS)?${AFTER_DOCUMENT_NAME},?\\s+\\(?` +
    `(?:(?<dates>${listPattern(DATE)})|(?<task>T-\\d+))`,
  "g",
);

/**
 * Every cited decision exists, and every cited task.
 *
 * @remarks
 * It also reads the list of decisions itself: nothing is ever removed from it, so an old entry stays right. An id is a
 * letter that the list uses and a number: `D2a`. `H2` is none as long as no decision begins with `H`. No pattern can tell
 * the telephone "S24" from a decision, so a name in quotes is none either.
 */
export const citedDecisions: DocsRule = {
  name: "cited decisions exist",
  find: ({ prose }) => {
    const entries = listEntries(prose.get(DECISIONS));
    const unknownEntries = findInProse(prose, BY_DATE_OR_TASK, ({ groups = {} }) => {
      const { dates, task = "" } = groups;
      const cited = dates?.match(new RegExp(DATE, "g")) ?? [task];
      return cited
        .filter((entry) => !entries.has(entry))
        .map(
          (entry) =>
            `cites the decision of ${entry}, but no entry of ${DECISIONS} begins with it. Correct it, or write the ` +
            "decision down first.",
        );
    });
    return [...findUnknownIds(prose), ...unknownEntries];
  },
};

function findUnknownIds(prose: FileTexts): readonly Finding[] {
  const decisions = collect(prose.get(DECISIONS), /\*\*([A-Z]\d+[a-z]?)\*\*/g);
  const tasks = collect(prose.get(PLAN), /^### (T-\d+) ·/gm);
  const letters = [...new Set([...decisions].map(([letter]) => letter))].join("");
  // Not `S-072`, which is a feature of the SPEC, and not `C1-extra`.
  const id = new RegExp(`(?<![\\w.§/#"-])(?:([${letters}]\\d+[a-z]?)|(T-\\d+))(?![\\w-])`, "g");
  return findInProse(prose, id, ([, decision, task]) => {
    if (decision !== undefined && !decisions.has(decision)) {
      return [
        `cites ${decision}, which ${DECISIONS} does not have. Correct the id, or write the decision down first. A name ` +
          `that is no decision stands in quotes: "${decision}".`,
      ];
    }
    if (task !== undefined && !tasks.has(task)) {
      return [
        `cites ${task}, which is no task of ${PLAN} §12. Correct the number, or add the task there first.`,
      ];
    }
    return [];
  });
}

/** Returns the dates and the tasks that entries begin with: `- 2026-12-22 · T-04, layers.` */
function listEntries(list: string | undefined): ReadonlySet<string> {
  return new Set([
    ...collect(list, /^- (\d{4}-\d{2}-\d{2}) ·/gm),
    ...collect(list, /^- [\d-]+ · (T-\d+)\b/gm),
  ]);
}

function collect(text: string | undefined, pattern: RegExp): ReadonlySet<string> {
  return new Set([...(text ?? "").matchAll(pattern)].map(([, name = ""]) => name));
}
