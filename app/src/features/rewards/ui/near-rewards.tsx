// The few rewards that the reader is closest to, with how far that is.
import type { ReactNode } from "react";
import { useRewardName } from "../../../shell/emblems/index.ts";
import type { ShelvedReward } from "../cabinet.ts";
import { showReward } from "../chosen-reward.ts";
import { useHowEarned } from "../use-how-earned.ts";
import { Emblem } from "./emblem.tsx";
import { ProgressBar } from "./progress-bar.tsx";
import "./near-rewards.css";

/** Draws a line for each. */
export function NearRewards({
  rewards,
}: {
  readonly rewards: readonly ShelvedReward[];
}): ReactNode {
  const sayName = useRewardName();
  const { sayHow, sayDone } = useHowEarned();
  return (
    <ul className="near-rewards">
      {rewards.map((progress) => {
        const { reward, share, isEarned } = progress;
        const done = sayDone(progress);
        return (
          <li key={reward.code}>
            <button
              type="button"
              className="near-reward"
              onClick={() => {
                showReward(reward.code);
              }}
            >
              <Emblem of={`reward-${reward.code}`} isEarned={isEarned} />
              <span className="near-reward-words">
                <span className="near-reward-name">{sayName(reward.code)}</span>
                <span>{sayHow(reward.code)}</span>
                <ProgressBar share={share} />
                {done !== undefined && <span className="near-reward-done">{done}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
