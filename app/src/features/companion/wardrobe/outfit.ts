// How it is kept what the hedgehog wears.
import { OUTFIT, OUTFIT_ID, type Outfit, type WearPlace } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { tellCompanions } from "../tell-companions.ts";

/**
 * Puts something on one place, and draws the hedgehog anew wherever it is.
 *
 * @param code - A piece, `WEARS_NOTHING`, or `undefined` for what belongs to its age.
 * @returns Why it was not kept, or nothing.
 */
export const wear = (
  context: ModuleContext,
  place: WearPlace,
  code: string | undefined,
): Promise<Failure | undefined> => change(context, (old) => ({ ...old, [place]: code }));

/** Keeps that so many pieces were seen in the wardrobe. Never less than before. */
export const keepSeen = (context: ModuleContext, count: number): Promise<Failure | undefined> =>
  change(context, (old) => ({ ...old, seen: Math.max(old.seen, count) }));

async function change(
  context: ModuleContext,
  next: (old: Outfit) => Outfit,
): Promise<Failure | undefined> {
  const kept = await context
    .bodyOf(storagePort)
    .change(OUTFIT, OUTFIT_ID, (old) => next(chosenOf(old)));
  if (!kept.ok) return kept.error;
  await tellCompanions();
  return undefined;
}

/** Without the id and the version, which the storage writes itself. */
const chosenOf = (old: Outfit | undefined): Outfit => ({
  head: old?.head,
  eyes: old?.eyes,
  neck: old?.neck,
  seen: old?.seen ?? 0,
});
