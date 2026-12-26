// What came from the server becomes part of this device, by the rules that a backup follows too.
import { EARLIER_GROWTH } from "@app/core/companion";
import type { FactKind, RecordKind, Result, Stored, StoredRecord } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import {
  BOOK_LIST_CHOICE,
  type Change,
  JOIN_RULES,
  type JoinRule,
  keyOfChange,
  type Marks,
  markOf,
  NOTHING_EARLIER,
} from "@app/core/sync";
import type { StorageBody } from "../storage/index.ts";
import { goingAway, LIST_KINDS, lookAround } from "./look-around.ts";

/** What arrives, and what both sides had in common before. */
interface Arrival {
  /** At most one for a record. */
  readonly changes: readonly Change[];
  readonly marks: Marks;
}

const keyOf = ({ kind, id }: Pick<Change, "kind" | "id">): string => keyOfChange(kind, id);

/**
 * Joins what has arrived with what is here, and returns the marks of what both sides have now.
 *
 * What was deleted there goes first: the sum of a deleted history counts only sessions that are gone here too. So everything that
 * has arrived has to come in one call.
 */
export async function bringIn(
  storage: StorageBody,
  { changes, marks }: Arrival,
): Promise<Result<Marks>> {
  const coming = new Map(changes.map((change) => [keyOf(change), markOf(change.record)]));
  const isChanged = (rule: JoinRule<object>, record: Stored<object>): boolean => {
    const key = keyOfChange(rule.kind.name, record.id);
    const mark = markOf(goingAway(rule, record, (book) => book));
    return mark !== marks[key] && mark !== coming.get(key);
  };
  const erased = await storage.erase(({ list }) => ({
    gone: JOIN_RULES.map((rule) => ({
      kind: rule.kind,
      ids: idsToErase(rule, changes, (id) => {
        const here = list(rule.kind).records.find((record) => record.id === id);
        return here === undefined || rule.kind.keeps === "all" || !isChanged(rule, here);
      }),
    })),
  }));
  if (!erased.ok) return erased;
  const records = changes.filter(({ record }) => record !== null);
  const brought = await storage.bringIn(
    JOIN_RULES.map((rule) => ({
      kind: rule.kind,
      records: recordsOf(rule, records),
      choose: (here, record, kept) =>
        rule.join({ here, coming: record, list: kept.list, isChanged: changedBy(isChanged) }),
    })),
  );
  if (!brought.ok) return brought;
  return markArrived(storage, { changes, marks });
}

function idsToErase(
  { kind }: JoinRule<object>,
  changes: readonly Change[],
  mayGo: (id: string) => boolean,
): readonly string[] {
  return changes
    .filter(({ kind: name, record }) => name === kind.name && record === null)
    .map(({ id }) => id)
    .filter(mayGo);
}

function recordsOf({ kind }: JoinRule<object>, changes: readonly Change[]): readonly unknown[] {
  const own = changes.filter(({ kind: name }) => name === kind.name).map(({ record }) => record);
  // A session can come back that a sum of here stands for, so the sum is joined anew.
  const isSum = kind.name === EARLIER_GROWTH.name;
  return isSum && changes.some((one) => one.kind === SESSION.name)
    ? [NOTHING_EARLIER, ...own]
    : own;
}

/** Finds the rule of the kind that a rule asks about. */
function changedBy(isChanged: (rule: JoinRule<object>, record: Stored<object>) => boolean) {
  return <Other>(kind: RecordKind<Other> | FactKind<Other>, record: Stored<Other>): boolean => {
    const rule = JOIN_RULES.find((one) => one.kind.name === kind.name);
    return rule === undefined || isChanged(rule, record);
  };
}

/** Looks at what is here now. What has not come in gets no mark: a mark without a record would mean that it was deleted here. */
async function markArrived(
  storage: StorageBody,
  { changes, marks }: Arrival,
): Promise<Result<Marks>> {
  const looked = await lookAround(storage);
  if (!looked.ok) return looked;
  const here = new Map<string, StoredRecord | "unread">();
  for (const { kind, records, unread } of looked.value.held) {
    for (const record of records) here.set(keyOfChange(kind, record.id), record);
    for (const id of unread) here.set(keyOfChange(kind, id), "unread");
  }
  const versions = new Map(JOIN_RULES.map(({ kind }) => [kind.name, kind.version]));
  // The server has forgotten the list of books whenever the reader said no to it, also when a yes came after that.
  const hasNewChoice = changes.some(({ kind }) => kind === BOOK_LIST_CHOICE.name);
  const agreed = hasNewChoice ? withoutBookList(marks) : marks;
  const arrived = changes.map((change) => {
    const key = keyOf(change);
    const { kind, record } = change;
    const own = here.get(key);
    if (record === null || own === undefined) return [key, undefined] as const;
    // A record of a newer app has not touched the one that is here. That one stays, and does not go out over the newer one.
    const isTooNew = record.version > (versions.get(kind) ?? 0) && own !== "unread";
    return [key, markOf(isTooNew ? own : record)] as const;
  });
  return { ok: true, value: withoutGaps({ ...agreed, ...Object.fromEntries(arrived) }) };
}

const withoutGaps = (marks: Marks): Marks =>
  Object.fromEntries(Object.entries(marks).filter(([, mark]) => mark !== undefined));

/** Leaves out the marks of everything that tells which books somebody has. */
export function withoutBookList(marks: Marks): Marks {
  return Object.fromEntries(
    Object.entries(marks).filter(([key]) => !LIST_KINDS.has(key.slice(0, key.indexOf(":")))),
  );
}
