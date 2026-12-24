// The name of the hedgehog: what is taken for one, and how it is kept.
import { COMPANION_NAME, COMPANION_NAME_ID } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { tellCompanions } from "./companion-store.ts";

/** The most letters of a name: as many as fit into two lines of the title on a small phone. */
export const LONGEST_NAME = 24;

/** Takes the spaces around a name away and makes one of several between its words. Empty when there is no letter in it. */
export function tidyName(written: string): string {
  return written.trim().replaceAll(/\s+/g, " ").slice(0, LONGEST_NAME).trim();
}

/**
 * Keeps the name, tells the app of it, and draws it wherever the hedgehog is.
 *
 * @param context - The context of `feature.companion`.
 * @param name - From {@link tidyName}, and not empty.
 * @param before - The name until now. The same one again is kept and is no news.
 * @returns Why it was not kept, or nothing.
 */
export async function keepName(
  context: ModuleContext,
  name: string,
  before: string | undefined,
): Promise<Failure | undefined> {
  const saved = await saveChoice(context.bodyOf(storagePort), {
    kind: COMPANION_NAME,
    id: COMPANION_NAME_ID,
    fields: () => ({ name }),
  });
  if (!saved.ok) return saved.error;
  if (name !== before) context.send("companion.renamed", { name });
  await tellCompanions();
  return undefined;
}
