// The growth trail: 100 levels, six ages, and where the hedgehog is now. Each level says what it gives, as far as one can see.
import { ageOf, STEP_MINUTES } from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";
import { type ReactNode, useEffect, useRef } from "react";
import { FailureNote, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { growthNow } from "../next-step.ts";
import { AGE_WORDS, WhatIsMissing } from "../ui/growth-now.tsx";
import { useCompanion } from "../use-companion.ts";
import { useRoomWords } from "../use-later-texts.ts";
import { companionWords } from "../words.ts";
import { TrailRow } from "./trail-row.tsx";
import { listSteps } from "./trail-steps.ts";
import "./growth-screen.css";

/** Shows the trail once the names of the gifts are there. */
export function GrowthScreen({ context }: PartProps): ReactNode {
  return useRoomWords() && <OpenTrail context={context} />;
}

/** Opens the trail at the level of the hedgehog. */
function OpenTrail({ context }: PartProps): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const view = useCompanion(context);
  if (view.state === "reading") return null; // as on the screen of the hedgehog
  if (view.state === "unreadable") {
    return (
      <Screen title={say("trail.title")}>
        <FailureNote failure={view.failure} />
      </Screen>
    );
  }
  const growth = growthNow(view.records);
  return (
    <Screen title={say(AGE_WORDS[ageOf(growth.level)])}>
      {view.failure && <FailureNote failure={view.failure} />}
      <p className="companion-trail-now">
        <strong>{fillText(say("growth.level"), { level: String(growth.level) })}.</strong>{" "}
        <WhatIsMissing next={growth.next} />{" "}
        {fillText(say("trail.rule"), { time: writeMinutes(STEP_MINUTES, language) })}
      </p>
      <Trail records={view.records} level={growth.level} />
    </Screen>
  );
}

interface TrailProps {
  readonly records: ReadingRecords;
  readonly level: number;
}

function Trail({ records, level }: TrailProps): ReactNode {
  const say = useWords(companionWords);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [around, here] = [box.current, box.current?.querySelector('[aria-current="step"]')];
    if (!around || !here) return;
    const [outer, inner] = [around.getBoundingClientRect(), here.getBoundingClientRect()];
    // Only the trail moves: `scrollIntoView` would take the heading out of sight too.
    around.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
  }, [level]);
  return (
    // It has the focus, so that the arrow keys walk the trail.
    <div
      ref={box}
      className="companion-trail"
      role="region"
      aria-label={say("trail.name")}
      tabIndex={0}
    >
      <ol className="companion-trail-steps" reversed>
        {listSteps(records).map((step) => (
          <TrailRow key={step.level} step={step} today={records.today} />
        ))}
      </ol>
    </div>
  );
}
