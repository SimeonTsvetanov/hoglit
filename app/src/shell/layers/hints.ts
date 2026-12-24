// What is shown to a reader once and then never again: a hint, a note about a new version. One record for each on this device.
import {
  defineRecord,
  type ModuleContext,
  type RecordKind,
  type SchemasOf,
} from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import * as z from "zod/mini";

/** Something that is shown once. Its id is the module and the name of the hint. */
export interface Hint {
  readonly isShown: boolean;
}

/** The kind `hint`. Its version is the number of the storage step that begins it. */
export const HINT: RecordKind<Hint> = defineRecord({
  name: "hint",
  version: 11,
  fields: { isShown: z.boolean() } satisfies SchemasOf<Hint>,
});

/**
 * Tells whether the hint was never shown, and writes down that it is now: before it is seen, so that it does not come back
 * after a kill. When the storage cannot say, it stays away.
 *
 * @param name - The module and the name of the hint: `feature.reader.tap-bands`.
 */
export async function claimHint({ bodyOf }: ModuleContext, name: string): Promise<boolean> {
  const storage = bodyOf(storagePort);
  const known = await storage.read(HINT, name);
  if (!known.ok || known.value?.isShown === true) return false;
  await saveChoice(storage, { kind: HINT, id: name, fields: () => ({ isShown: true }) });
  return true;
}
