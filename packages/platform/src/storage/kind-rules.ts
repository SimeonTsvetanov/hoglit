// The mistakes a caller can make with a kind. Each is a bug, so each throws, and the port turns that into a rejection.
import type { FactKind, RecordKind } from "@app/core/contracts";
import type { StorageStep } from "./step.ts";

/** A kind of record or a kind of fact: what `read` and `list` accept. */
export type AnyKind<Fields> = RecordKind<Fields> | FactKind<Fields>;

/**
 * Makes sure that a kind and the storage steps describe the same records.
 *
 * @throws An error when no step creates the kind, or when its `keeps` or its `version` differs from its steps. Records
 * written with such a kind could not be read by the next version of the app.
 */
export function assertFitsSteps(kind: AnyKind<unknown>, steps: readonly StorageStep[]): void {
  const { name, version, keeps } = kind;
  const created = steps.find(({ creates }) => Object.hasOwn(creates, name))?.creates[name];
  if (created === undefined) {
    throw new Error(
      `No storage step creates the kind "${name}". Add a step that names it in \`creates\`.`,
    );
  }
  if (created !== keeps) {
    throw new Error(
      `The kind "${name}" keeps "${keeps}", but its storage step says "${created}". A released step never changes: ` +
        "correct the kind, or give the new one its own name.",
    );
  }
  const last = steps.findLast(
    ({ creates, changes }) => Object.hasOwn(creates, name) || Object.hasOwn(changes, name),
  );
  if (last?.number !== version) {
    throw new Error(
      `The kind "${name}" has version ${String(version)}, but step ${String(last?.number)} is the last one that ` +
        "touches it. Set the version to that number, or add the missing step.",
    );
  }
}

/** Makes sure that a call which writes got a kind of record, or a kind of fact. The types say so too; a cast does not. */
export function assertKeeps(kind: AnyKind<unknown>, keeps: "latest" | "all"): void {
  if (kind.keeps === keeps) return;
  throw new Error(
    kind.keeps === "all"
      ? `"${kind.name}" is a kind of fact, and a fact is never changed or removed. Add a newer fact that corrects it.`
      : `"${kind.name}" is a kind of record, and \`add\` takes only facts. Write it with \`change\`.`,
  );
}
