// How it is kept that the reader has taken the finds out of the boat.
import { OPENED_FINDS, OPENED_FINDS_ID } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { tellCompanions } from "../companion-store.ts";

/**
 * Keeps that the finds of so many steps are in the jar, and draws the hedgehog anew. Never less than before: two windows of the
 * app may be open.
 *
 * @param context - The context of `feature.companion`.
 * @returns Why it was not kept, or nothing. The finds then wait in the boat again.
 */
export async function keepOpened(
  context: ModuleContext,
  steps: number,
): Promise<Failure | undefined> {
  const kept = await context
    .bodyOf(storagePort)
    .change(OPENED_FINDS, OPENED_FINDS_ID, (old) => ({ count: Math.max(old?.count ?? 0, steps) }));
  if (!kept.ok) return kept.error;
  await tellCompanions();
  return undefined;
}
