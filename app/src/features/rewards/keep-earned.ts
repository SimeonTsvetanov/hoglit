// Gives the rewards that the reading has earned.
import type { ListenerOf, ModuleContext } from "@app/core/contracts";
import { achievementsOf, earnedBy, REWARD, type RewardCode } from "@app/core/rewards";
import { localTimeOf } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { readMoment } from "../../shell/daylight/index.ts";
import { type KeptReading, readKeptReading } from "../../shell/recorder/index.ts";
import { tellOfRewards } from "./follow-rewards.ts";

/**
 * Looks through all that was ever read, and keeps every reward that is new. One that is kept already stays as it is, also in
 * another window that looks at the same moment, so each is told once.
 *
 * @returns The reading, for a screen that shows how far the rest is.
 */
export async function giveRewards(context: ModuleContext): Promise<KeptReading> {
  const storage = context.bodyOf(storagePort);
  const [reading, kept] = await Promise.all([
    readKeptReading(storage, localTimeOf(readMoment()).day),
    storage.list(REWARD),
  ]);
  if (reading.state === "unreadable") return reading;
  if (!kept.ok) return { state: "unreadable", failure: kept.error };
  const known = new Set(
    [...kept.value.records, ...kept.value.unread].map(({ id }) => id), // a newer one cannot be read, but it is there
  );
  const earned = earnedBy(achievementsOf(reading.records)).filter((code) => !known.has(code));
  for (const code of earned) {
    const news: RewardCode[] = [];
    const saved = await storage.change(REWARD, code, (before) => {
      if (before === undefined) news.push(code);
      return before ?? { isSeen: false };
    });
    if (!saved.ok) return { ...reading, failure: saved.error };
    for (const isNew of news) context.send("reward.earned", { code: isNew });
  }
  if (earned.length > 0) await tellOfRewards();
  return reading;
}

/** Somebody has read: gives what that has earned. */
export const lookForRewards: ListenerOf<"session.ended"> = async (_session, context) => {
  const reading = await giveRewards(context);
  if (reading.failure === undefined) return;
  throw new Error(
    "The rewards of this session were not kept. The next session or a look into the cabinet tries again. The cause follows; " +
      "docs/ERRORS.md says what a code means.",
    { cause: reading.failure },
  );
};
