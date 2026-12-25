// The cabinet: what is new, what is close, the seals of the years, and all rewards in their groups.
import { REWARD_GROUPS, REWARDS, type RewardCode, type RewardGroup } from "@app/core/rewards";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Section } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { Cabinet } from "../cabinet.ts";
import { markSeen } from "../mark-seen.ts";
import { useCabinet } from "../use-cabinet.ts";
import { useCabinetWords } from "../use-cabinet-words.ts";
import { cabinetWords } from "../words.ts";
import { NearRewards } from "./near-rewards.tsx";
import { ProgressBar } from "./progress-bar.tsx";
import { RewardGrid } from "./reward-grid.tsx";
import { YearSeals } from "./year-seals.tsx";
import "./rewards-screen.css";

/** Shows the cabinet once its texts are there. */
export function RewardsScreen({ context }: PartProps): ReactNode {
  return useCabinetWords() && <OpenCabinet context={context} />;
}

/** Whoever opens the cabinet knows of all that is in it. */
function OpenCabinet({ context }: PartProps): ReactNode {
  const say = useWords(cabinetWords);
  const view = useCabinet(context);
  const fresh = useFresh(view.state === "open" ? view.unseen : NONE);
  useEffect(() => {
    if (view.state === "open" && view.unseen.length > 0) void markSeen(context, view.unseen);
  }, [context, view]);
  if (view.state === "opening") return null; // for a moment: an empty cabinet would look like a loss
  if (view.state === "unreadable") {
    return (
      <Screen title={say("cabinet.title")}>
        <FailureNote failure={view.failure} />
      </Screen>
    );
  }
  return (
    <Screen title={say("cabinet.title")} isWide>
      <div className="rewards">
        {view.failure && <FailureNote failure={view.failure} />}
        <Count of={view} />
        <Shelves cabinet={view} fresh={fresh} />
        <p className="rewards-note">{say("honest")}</p>
      </div>
    </Screen>
  );
}

const NONE: readonly RewardCode[] = [];

/** Returns what was new since this screen opened. It is marked as seen at once, and still stands on top until the reader leaves. */
function useFresh(unseen: readonly RewardCode[]): readonly RewardCode[] {
  const [fresh, setFresh] = useState(NONE);
  const added = unseen.filter((code) => !fresh.includes(code));
  if (added.length === 0) return fresh;
  const all = [...fresh, ...added];
  setFresh(all);
  return all;
}

function Count({ of: { rewards } }: { readonly of: Cabinet }): ReactNode {
  const say = useWords(cabinetWords);
  const count = rewards.filter(({ isEarned }) => isEarned).length;
  return (
    <div className="rewards-count">
      <p>{fillText(say("count"), { count: String(count), all: String(REWARDS.length) })}</p>
      <ProgressBar share={count / REWARDS.length} />
    </div>
  );
}

const GROUP_WORDS = {
  oneDay: "group.oneDay",
  oneSitting: "group.oneSitting",
  days: "group.days",
  weeks: "group.weeks",
  months: "group.months",
  hours: "group.hours",
  books: "group.books",
  listening: "group.listening",
  timesOfDay: "group.timesOfDay",
  specialDays: "group.specialDays",
  together: "group.together",
  variety: "group.variety",
} as const satisfies Readonly<Record<RewardGroup, string>>;

interface ShelvesProps {
  readonly cabinet: Cabinet;
  readonly fresh: readonly RewardCode[];
}

function Shelves({ cabinet: { rewards, near, seals }, fresh }: ShelvesProps): ReactNode {
  const say = useWords(cabinetWords);
  return (
    <>
      {fresh.length > 0 && (
        <Section title={say("new.title")}>
          <RewardGrid rewards={rewards.filter(({ reward }) => fresh.includes(reward.code))} />
        </Section>
      )}
      {near.length > 0 && (
        <Section title={say("near.title")}>
          <NearRewards rewards={near} />
        </Section>
      )}
      <Section title={say("seals.title")}>
        <YearSeals seals={seals} />
      </Section>
      {REWARD_GROUPS.map((group) => (
        <Section key={group} title={say(GROUP_WORDS[group])}>
          <RewardGrid rewards={rewards.filter(({ reward }) => reward.group === group)} />
        </Section>
      ))}
    </>
  );
}
