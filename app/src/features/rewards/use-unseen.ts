// The rewards that the reader has not heard of yet, for the note on the shelf.
import type { ModuleContext } from "@app/core/contracts";
import { REWARD } from "@app/core/rewards";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";
import { followRewards } from "./follow-rewards.ts";

/** Returns their codes. Empty also when the storage cannot say: then there is nothing to be happy about on the shelf. */
export function useUnseen(context: ModuleContext): readonly string[] {
  const [codes, setCodes] = useState<readonly string[]>([]);
  useEffect(() => {
    let isDrawn = true;
    const reload = async (): Promise<void> => {
      const kept = await context.bodyOf(storagePort).list(REWARD);
      if (!isDrawn || !kept.ok) return;
      setCodes(kept.value.records.filter(({ isSeen }) => !isSeen).map(({ id }) => id));
    };
    const end = followRewards(reload);
    void reload();
    return () => {
      isDrawn = false;
      end();
    };
  }, [context]);
  return codes;
}
