// How records leave and come in: `copyOut` and `bringIn` of the third port.
import type { Result, StoredRecord } from "@app/core/contracts";
import type { BroughtIn, CarrierPort, IncomingRecords } from "./carrier-port.ts";
import { attempt, type StorageDevice } from "./device.ts";
import type { StorageView } from "./eraser-port.ts";
import { EVERY_KEY, keyOf, keyPrefixOf } from "./keys.ts";
import { type AnyKind, assertFitsSteps } from "./kind-rules.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, openAll, openIfKept, openRecord } from "./stored-record.ts";
import { writeInOneStep } from "./write-in-one-step.ts";

interface Kept {
  readonly device: StorageDevice;
  readonly steps: readonly StorageStep[];
}

/** Tells whether something has the two fields of every record. What else is in it, its kind says. */
function isStoredRecord(raw: unknown): raw is StoredRecord {
  if (typeof raw !== "object" || raw === null) return false;
  return (
    "id" in raw &&
    typeof raw.id === "string" &&
    raw.id !== "" &&
    "version" in raw &&
    typeof raw.version === "number"
  );
}

/** Does what {@link CarrierPort.copyOut} promises. */
export async function copyOut(
  { device, steps }: Kept,
  kinds: readonly AnyKind<unknown>[],
): ReturnType<CarrierPort["copyOut"]> {
  for (const kind of kinds) assertFitsSteps(kind, steps);
  const kept = await attempt(() => device.getAll(EVERY_KEY));
  if (!kept.ok) return kept;
  const copies = kinds.map(({ name }) => {
    const ofKind = [...kept.value].filter(([key]) => key.startsWith(keyPrefixOf(name)));
    // Nobody can do anything with a thing that has no id, here or elsewhere.
    return [name, ofKind.map(([, record]) => record).filter(isStoredRecord)] as const;
  });
  return { ok: true, value: new Map(copies) };
}

/** Looks at the records as they are now, with everything that was brought in so far. */
function viewOf(kept: ReadonlyMap<string, unknown>, steps: readonly StorageStep[]): StorageView {
  return {
    list: (kind) => {
      assertFitsSteps(kind, steps);
      const keyPrefix = keyPrefixOf(kind.name);
      const ofKind = [...kept].filter(([key]) => key.startsWith(keyPrefix));
      return openAll(kind, new Map(ofKind), steps);
    },
  };
}

/** What becomes of one record: what is stored, nothing, or that it cannot be read. */
type Fate = StoredRecord | "stays" | "damaged";

function decide(
  { kind, choose }: IncomingRecords<object>,
  raw: unknown,
  {
    now,
    steps,
  }: { readonly now: ReadonlyMap<string, unknown>; readonly steps: readonly StorageStep[] },
): Fate {
  if (!isStoredRecord(raw)) return "damaged";
  const { id } = raw;
  const here = openIfKept({ kind, id, stored: now.get(keyOf(kind.name, id)), steps });
  const coming = openRecord({ kind, id, stored: raw, steps });
  if (!coming.ok && coming.error.code !== "RECORD_NEWER") return "damaged";
  if (!here.ok && here.error.code === "RECORD_NEWER") return "stays";
  const before = here.ok ? here.value : undefined;
  // A fact is stored in the form in which it was written, and so is what only a newer version of the app understands.
  if (!coming.ok || kind.keeps === "all") return before === undefined ? raw : "stays";
  const fields = choose(before, coming.value, viewOf(now, steps));
  if (fields === undefined) return "stays";
  // Both can have fields that the kind does not know, and `makeRecord` takes no others from here. The coming ones win.
  return makeRecord({ kind, id, fields, before: Object.assign({}, before, coming.value) });
}

/** Does what {@link CarrierPort.bringIn} promises. */
export async function bringIn(
  { device, steps }: Kept,
  incoming: readonly IncomingRecords<object>[],
): Promise<Result<BroughtIn>> {
  for (const { kind } of incoming) assertFitsSteps(kind, steps);
  // Counted outside, because the step answers only whether it was written.
  const damaged: unknown[] = [];
  const written = await writeInOneStep(device, "all", (kept) => {
    const now = new Map(kept);
    const writes = new Map<string, StoredRecord>();
    for (const records of incoming) {
      for (const raw of records.records) {
        const fate = decide(records, raw, { now, steps });
        if (fate === "damaged") damaged.push(raw);
        if (typeof fate === "string") continue;
        const key = keyOf(records.kind.name, fate.id);
        now.set(key, fate);
        writes.set(key, fate);
      }
    }
    return { ok: true, value: writes };
  });
  return written.ok ? { ok: true, value: { damaged: damaged.length } } : written;
}
