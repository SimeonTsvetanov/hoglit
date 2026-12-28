// The things of the room: how it is kept that a gift was unwrapped, and where everything is.
import { ROOM_THING } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { saveChoice } from "@app/platform/storage";
import { tellCompanions } from "./tell-companions.ts";
import type { ThingCode } from "./thing-codes.ts";
import { storageOf } from "./tour/kept-by.ts";

/** A thing, and the name of its place. `undefined` is the chest. */
interface ThingToKeep {
  readonly code: ThingCode;
  readonly place: string | undefined;
}

/**
 * Keeps where these things are, one after the other, and draws the room anew.
 *
 * @param context - The context of `feature.companion`.
 * @returns Why one of them was not kept, or nothing. Those before it are kept, and no thing is lost by that.
 */
export async function keepThings(
  context: ModuleContext,
  things: readonly ThingToKeep[],
): Promise<Failure | undefined> {
  const storage = storageOf(context);
  let failure: Failure | undefined;
  for (const { code, place } of things) {
    const saved = await saveChoice(storage, {
      kind: ROOM_THING,
      id: code,
      fields: () => ({ place }),
    });
    if (saved.ok) continue;
    failure = saved.error;
    break;
  }
  await tellCompanions();
  return failure;
}
