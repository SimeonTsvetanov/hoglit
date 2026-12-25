// Which reward the sheet shows. The address of a screen names no reward, so it is remembered here until the app closes.
import type { RewardCode } from "@app/core/rewards";
import { openScreen } from "../../shell/layers/index.ts";

let chosen: RewardCode | undefined;

/** Shows one reward from near. */
export function showReward(code: RewardCode): void {
  chosen = code;
  openScreen("sheet.reward");
}

/** Returns the reward that was tapped last. `undefined` after a new start, for a sheet that the history brings back. */
export const chosenReward = (): RewardCode | undefined => chosen;
