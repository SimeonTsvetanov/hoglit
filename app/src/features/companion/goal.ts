// The goal of a day: how it is kept.
import { DAILY_GOAL, DAILY_GOAL_ID } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { tellCompanions } from "./tell-companions.ts";

/**
 * Keeps the goal and draws it wherever the hedgehog is.
 *
 * @param context - The context of `feature.companion`.
 * @returns Why it was not kept, or nothing.
 */
export async function keepGoal(
  context: ModuleContext,
  minutes: number,
): Promise<Failure | undefined> {
  const saved = await saveChoice(context.bodyOf(storagePort), {
    kind: DAILY_GOAL,
    id: DAILY_GOAL_ID,
    fields: () => ({ minutes }),
  });
  if (!saved.ok) return saved.error;
  await tellCompanions();
  return undefined;
}
