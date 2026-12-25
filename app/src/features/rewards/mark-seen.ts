// Remembers which rewards the reader has seen. Apart from keep-earned.ts, because the shelf needs only this.
import type { ModuleContext } from "@app/core/contracts";
import { REWARD } from "@app/core/rewards";
import { storagePort } from "@app/platform/storage";
import { tellOfRewards } from "./follow-rewards.ts";

/** Remembers that the reader knows of these rewards. When that fails, they are told of once more, which harms nobody. */
export async function markSeen(context: ModuleContext, codes: readonly string[]): Promise<void> {
  const storage = context.bodyOf(storagePort);
  await Promise.all(codes.map((code) => storage.change(REWARD, code, () => ({ isSeen: true }))));
  await tellOfRewards();
}
