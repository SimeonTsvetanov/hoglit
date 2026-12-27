// This device and the server come to have the same: first what is new there comes in, then what is new here goes out.
import type { Result, StoredRecord } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import {
  type Change,
  divideChanges,
  findChanges,
  JOIN_RULES,
  keyOfChange,
  type Marks,
  markOf,
  RECORDS_IN_REQUEST,
} from "@app/core/sync";
import * as z from "zod/mini";
import type { StorageBody } from "../storage/index.ts";
import type { AskServer } from "./ask-server.ts";
import { bringIn, withoutBookList } from "./bring-in.ts";
import { LIST_KINDS, lookAround } from "./look-around.ts";
import { SIGNED_IN, SIGNED_IN_ID, type SignedIn } from "./records.ts";

/** What came of it. */
export interface CaughtUp {
  /** How many records of this device have changed by it. The running app may show what was there before. */
  readonly arrived: number;
}

/** What catching up works with. */
export interface CatchUpTools {
  readonly storage: StorageBody;
  readonly ask: AskServer;
  /** What the server has refused since the app was started, by key and mark. It is offered again after the next start. */
  readonly refused: Set<string>;
}

/** The server reads 64 KB at once, and what stands around the records needs some of it. */
const PIECE = {
  most: RECORDS_IN_REQUEST,
  bytes: 60_000,
  measure: (text: string): number => new TextEncoder().encode(text).length,
};

/** Each time that another device was faster, one more round is needed. More than a few would be a mistake of ours. */
const MOST_ROUNDS = 6;

/** The newest storage step that a kind of the profile has. */
export const NEWEST_STEP: number = Math.max(...JOIN_RULES.map(({ kind }) => kind.version));

const named = { kind: z.string(), id: z.string() };
/** Whether a record is a good one, the storage says when it comes in. Here it only has to be one, and to be the one it says. */
const record = z.looseObject({ id: z.string(), version: z.number() });
const change = z
  .object({ ...named, record: z.nullable(record) })
  .check(z.refine(({ id, record: own }) => own === null || own.id === id, "another id"));
const exchanged = z.object({
  records: z.array(change),
  upTo: z.number(),
  hasMore: z.boolean(),
  refused: z.array(z.object(named)),
});
type Exchanged = z.output<typeof exchanged>;

const keyOf = ({ kind, id }: Pick<Change, "kind" | "id">): string => keyOfChange(kind, id);
/** One record in one state of it. */
const nameState = (one: Change): string => `${keyOf(one)} ${markOf(one.record)}`;

/**
 * Catches up. Only for the window that has claimed the record of the sign-in.
 *
 * It can be broken off at any place: each step leaves both sides whole, and the next time goes on from there.
 */
export async function catchUp(tools: CatchUpTools): Promise<Result<CaughtUp>> {
  let arrived = 0;
  for (let round = 0; round < MOST_ROUNDS; round += 1) {
    const kept = await tools.storage.read(SIGNED_IN, SIGNED_IN_ID);
    if (!kept.ok) return kept;
    if (kept.value === undefined) break; // the reader has signed out meanwhile
    const received = await receive(tools, kept.value);
    if (!received.ok) return received;
    arrived += received.value.arrived;
    const sent = await send(tools, received.value.now);
    if (!sent.ok) return sent;
    if (sent.value === "done") break;
  }
  return { ok: true, value: { arrived } };
}

/** What one direction needs to know, and what it knows afterwards. */
type State = Pick<SignedIn, "session" | "since" | "marks" | "step">;

/** Has everything that is new on the server, and then brings all of it in at once: `bringIn`. */
async function receive(
  { storage, ask }: CatchUpTools,
  { session, since, marks, step }: State,
): Promise<Result<{ readonly now: State; readonly arrived: number }>> {
  const news = new Map<string, Change>();
  let from = step === NEWEST_STEP ? since : 0;
  for (let hasMore = true; hasMore;) {
    const answered = await exchange(ask, { session, since: from, records: [] });
    if (!answered.ok) return answered;
    for (const one of answered.value.records) news.set(keyOf(one), asChange(one));
    hasMore = answered.value.hasMore && answered.value.upTo > from;
    from = answered.value.upTo;
  }
  // The list of books stays on each device. A device with a version before 0.45 may still have sent one.
  const changes = [...news.values()].filter(
    (one) => !LIST_KINDS.has(one.kind) && isNews(one, marks),
  );
  const brought =
    changes.length === 0
      ? { ok: true as const, value: marks }
      : await bringIn(storage, { changes, marks });
  if (!brought.ok) return brought;
  const now = { session, since: from, marks: brought.value, step: NEWEST_STEP };
  const saved = await save(storage, now);
  return saved.ok ? { ok: true, value: { now, arrived: changes.length } } : saved;
}

const asChange = ({ kind, id, record: own }: Exchanged["records"][number]): Change => ({
  kind,
  id,
  record: own satisfies StoredRecord | null,
});

/** The server also gives back what this device has sent itself. */
const isNews = (one: Change, marks: Marks): boolean => {
  const mark = marks[keyOf(one)];
  return one.record === null ? true : mark !== markOf(one.record);
};

/** Sends everything that is new here. "again": something came in between, which has to be joined first. */
async function send(
  { storage, ask, refused }: CatchUpTools,
  state: State,
): Promise<Result<"done" | "again">> {
  const looked = await lookAround(storage);
  if (!looked.ok) return looked;
  let now = { ...state, marks: withoutBookList(state.marks) };
  const leaving = looked.value.held.filter(({ kind }) => !LIST_KINDS.has(kind));
  const changes = findChanges(leaving, now.marks).filter((one) => !refused.has(nameState(one)));
  for (const piece of divideChanges(changes, PIECE)) {
    const { session, since } = now;
    const answered = await exchange(ask, { session, since, records: piece });
    if (!answered.ok) return answered;
    const { records, upTo, hasMore, refused: notTaken } = answered.value;
    const refusals = new Set(notTaken.map(keyOf));
    for (const one of piece) if (refusals.has(keyOf(one))) refused.add(nameState(one));
    // What is new there was not taken from here. When there is more of it, nobody knows which records that are.
    const isNewer = new Set(records.map(keyOf));
    const taken = hasMore
      ? []
      : piece.filter((one) => !refusals.has(keyOf(one)) && !isNewer.has(keyOf(one)));
    const hasNews = records.length > 0;
    now = { ...now, marks: withMarksOf(taken, now.marks), since: hasNews ? since : upTo };
    const saved = await save(storage, now);
    if (!saved.ok) return saved;
    if (hasNews) return { ok: true, value: "again" };
  }
  return { ok: true, value: "done" };
}

/** Notes that both sides have these. What is gone on both needs no mark. */
function withMarksOf(taken: readonly Change[], marks: Marks): Marks {
  const gone = new Set(taken.filter(({ record: own }) => own === null).map(keyOf));
  const kept = Object.entries(marks).filter(([key]) => !gone.has(key));
  const added = taken
    .filter(({ record: own }) => own !== null)
    .map((one) => [keyOf(one), markOf(one.record)] as const);
  return Object.fromEntries([...kept, ...added]);
}

const exchange = (
  ask: AskServer,
  { session, ...body }: Pick<State, "session" | "since"> & { readonly records: readonly Change[] },
): Promise<Result<Exchanged>> =>
  ask({ path: "/v1/profile/exchange", body, session, answer: exchanged });

/** Keeps what is common now, but only while somebody is signed in: who has signed out in another window stays so. */
async function save(storage: StorageBody, fields: State): Promise<Result<"done" | "gone">> {
  return storage.turnInto(SIGNED_IN, SIGNED_IN_ID, {
    record: { id: SIGNED_IN_ID, fields },
    factKind: SESSION,
    facts: [],
  });
}
