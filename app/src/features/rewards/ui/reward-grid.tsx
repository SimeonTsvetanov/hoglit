// Rewards side by side, each a button that shows it from near.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { ShelvedReward } from "../cabinet.ts";
import { showReward } from "../chosen-reward.ts";
import { NAME_OF } from "../names.ts";
import { cabinetWords } from "../words.ts";
import { Emblem } from "./emblem.tsx";
import "./reward-grid.css";

/** Draws the rewards in their order. */
export function RewardGrid({ rewards }: { readonly rewards: readonly ShelvedReward[] }): ReactNode {
  const say = useWords(cabinetWords);
  return (
    <ul className="reward-grid">
      {rewards.map(({ reward: { code }, isEarned }) => (
        <li key={code}>
          <button
            type="button"
            className="reward-tile"
            data-earned={isEarned || undefined}
            aria-label={fillText(say(isEarned ? "tile.earned" : "tile.notYet"), {
              name: say(NAME_OF[code]),
            })}
            onClick={() => {
              showReward(code);
            }}
          >
            <Emblem of={`reward-${code}`} isEarned={isEarned} />
            <span>{say(NAME_OF[code])}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
