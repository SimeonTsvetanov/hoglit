// Saving what the reader has just chosen, such as a language or a switch: one record whose whole content is the choice.
import type { RecordKind, Result } from "@app/core/contracts";
import type { StoragePort } from "./port.ts";

/** What {@link saveChoice} writes, and where. */
export interface Choice<Fields> {
  readonly kind: RecordKind<Fields>;
  readonly id: string;
  /** Asked for at the moment of writing, so of two quick choices the later one stays, whichever save ends last. */
  readonly fields: () => NoInfer<Fields>;
}

/**
 * Saves a choice, also over a damaged record.
 *
 * The storage writes nothing over a record it cannot read. A damaged one makes room here: all it held is what the reader
 * has just given again. A newer one is sound and can hold more than this version knows, so it stays, and the reader hears
 * that the choice was not saved.
 *
 * @example
 * await saveChoice(storage, { kind: LANGUAGE, id: "app", fields: () => ({ language }) });
 */
export async function saveChoice<Fields>(
  storage: StoragePort,
  { kind, id, fields }: Choice<Fields>,
): Promise<Result<void>> {
  const save = () => storage.change(kind, id, fields);
  const saved = await save();
  if (saved.ok || saved.error.code !== "RECORD_DAMAGED") return saved;
  const removed = await storage.remove(kind, id);
  return removed.ok ? save() : removed;
}
