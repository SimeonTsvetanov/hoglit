// The tools that make a storage body wrong in one place, for the other files of this folder.
// For the test of the kit only: a promise that no broken body fails would prove nothing.
import { createStorage } from "../../create-storage.ts";
import type { StorageDevice } from "../../device.ts";
import { createMemoryDevice } from "../../memory-device.ts";
import { createMemoryStorage } from "../../memory.ts";
import { keyOf } from "../../keys.ts";
import type { AnyKind } from "../../kind-rules.ts";
import type { StorageBody } from "../../eraser-port.ts";
import type { RawRecord, StorageStep } from "../../step.ts";
import type { OpenOverCells } from "../memory-bench.ts";

/** One body that is wrong on purpose. */
export interface BrokenBody {
  /** What it does wrong, read after "a body that". */
  readonly fault: string;
  readonly open: OpenOverCells;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

/** What a call without an answer returns when it went well. */
export const DONE = { ok: true, value: undefined } as const;

/** Returns the calls that are wrong. `cells` is what lies on the device. */
type BreakStorage = (storage: StorageBody, cells: Map<string, string>) => Partial<StorageBody>;

/** Breaks the memory body: what `breakIt` does not return works as before. */
export function brokenStorage(breakIt: BreakStorage): OpenOverCells {
  return (options) => {
    const storage = createMemoryStorage(options);
    return { ...storage, ...breakIt(storage, options.cells) };
  };
}

/** Returns the calls of the device that are wrong. */
type BreakDevice = (device: StorageDevice, cells: Map<string, string>) => Partial<StorageDevice>;

/** Breaks the device under the memory body, and leaves the shared part as it is. */
export function brokenDevice(breakIt: BreakDevice): OpenOverCells {
  return ({ cells, steps }) => {
    const device = createMemoryDevice(cells);
    return createStorage({ ...device, ...breakIt(device, cells) }, steps);
  };
}

/** Gives the memory body other steps than the app has. */
export function brokenSteps(
  breakIt: (steps: readonly StorageStep[]) => readonly StorageStep[],
): OpenOverCells {
  return ({ cells, steps }) => createMemoryStorage({ cells, steps: breakIt(steps) });
}

/** Waits for a call. When it rejects with a bug whose message holds these words, `instead` gives the answer. */
export async function orInstead<Value>(
  call: Promise<Value>,
  words: string,
  instead: (bug: Error) => Value,
): Promise<Value> {
  try {
    return await call;
  } catch (bug: unknown) {
    if (bug instanceof Error && bug.message.includes(words)) return instead(bug);
    throw bug;
  }
}

/** Puts fields into a cell without looking at them, and calls it a success. */
export function storeUnchecked(
  cells: Map<string, string>,
  kind: Pick<AnyKind<unknown>, "name" | "version">,
  id: string,
  fields: unknown,
): typeof DONE {
  // because spreading works for any value, and a body that looks at nothing does not ask which one it got
  const record = { ...(fields as object), id, version: kind.version };
  cells.set(keyOf(kind.name, id), JSON.stringify(record));
  return DONE;
}

/** Edits the record in a cell behind the back of the storage. */
export function editCell(
  cells: Map<string, string>,
  key: string,
  edit: (record: RawRecord) => object,
): void {
  const before = cells.get(key);
  if (before === undefined) return;
  // because the cells of a bench hold only records
  const after = JSON.stringify(edit(JSON.parse(before) as RawRecord));
  if (after !== before) cells.set(key, after);
}

/**
 * Turns the bugs whose message holds these words into a success that did nothing.
 *
 * @param only - The one call that is silent; all when it is left out. A kit that forgets to try this call with such
 * a mistake does not find the body.
 */
export function silentAbout(words: string, only?: keyof StorageBody): OpenOverCells {
  const hide = <Value>(
    name: keyof StorageBody,
    call: Promise<Value>,
    instead: Value,
  ): Promise<Value> =>
    only === undefined || only === name ? orInstead(call, words, () => instead) : call;
  const noList = { ok: true, value: { records: [], unread: [] } } as const;
  return brokenStorage((storage) => ({
    read: (kind, id) => hide("read", storage.read(kind, id), DONE),
    list: (kind) => hide("list", storage.list(kind), noList),
    change: (kind, id, next) => hide("change", storage.change(kind, id, next), DONE),
    remove: (kind, id) => hide("remove", storage.remove(kind, id), DONE),
    add: (kind, id, fact) => hide("add", storage.add(kind, id, fact), DONE),
    turnInto: (kind, id, into) =>
      hide("turnInto", storage.turnInto(kind, id, into), { ok: true, value: "done" }),
    claim: (kind, id) => hide("claim", storage.claim(kind, id), DONE),
    erase: (choose) => hide("erase", storage.erase(choose), DONE),
    copyOut: (kinds) => hide("copyOut", storage.copyOut(kinds), { ok: true, value: new Map() }),
    bringIn: (incoming) =>
      hide("bringIn", storage.bringIn(incoming), { ok: true, value: { damaged: 0 } }),
  }));
}
