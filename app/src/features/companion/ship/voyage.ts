// How far this device has seen the ship grow: the highest level, below which nobody falls, and the cabins that were seen open.
import { growthOf, levelOf, type Voyage, VOYAGE, VOYAGE_ID } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { localTimeOf } from "@app/core/sessions";
import { type StoragePort, storagePort } from "@app/platform/storage";
import { readMoment } from "../../../shell/daylight/index.ts";
import { readKeptReading } from "../../../shell/recorder/index.ts";
import { tellCompanions } from "../tell-companions.ts";

/**
 * Keeps what is new of it. Neither number ever becomes less: two windows of the app may be open.
 *
 * @param storage - That of the reader, or during a tour the one that `storageOf` gives.
 * @returns Why it was not kept, or nothing.
 */
export async function keepVoyage(
  storage: StoragePort,
  { level = 1, cabins = 0 }: Partial<Voyage>,
): Promise<Failure | undefined> {
  const kept = await storage.change(VOYAGE, VOYAGE_ID, (old) => ({
    level: Math.max(old?.level ?? 1, level),
    cabins: Math.max(old?.cabins ?? 0, cabins),
  }));
  if (!kept.ok) return kept.error;
  await tellCompanions();
  return undefined;
}

/** Hears `session.ended`: a level that was reached stays reached, and every hedgehog that is drawn reads anew. */
export async function hearSession(_ended: unknown, context: ModuleContext): Promise<void> {
  const { day } = localTimeOf(readMoment());
  const storage = context.bodyOf(storagePort); // what was read is kept, also during a tour
  const reading = await readKeptReading(storage, day);
  if (reading.state === "read") {
    const { sessions, earlierGrowth } = reading.records;
    const failure = await keepVoyage(storage, {
      level: levelOf(growthOf(sessions, earlierGrowth)),
    });
    if (failure === undefined) return;
  }
  await tellCompanions();
}
