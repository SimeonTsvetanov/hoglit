// The quiet note on the shelf when something was earned. It never comes over a page that somebody reads.
import type { RewardCode } from "@app/core/rewards";
import type { ComponentProps, ReactNode } from "react";
import { openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { NewsNote, Row } from "../../../shell/look/index.ts";
import { useLaterWords, useSayCount, useWords } from "../../../shell/words/index.ts";
import { markSeen } from "../mark-seen.ts";
import { NAME_OF } from "../names.ts";
import { useUnseen } from "../use-unseen.ts";
import { cabinetWords, rewardsWords } from "../words.ts";

/** A star in a ring. */
const EARNED =
  "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z";

/** Empty most of the time. It says the name of one reward, or how many there are. */
export function ShelfNews({ context }: PartProps): ReactNode {
  const say = useWords(rewardsWords);
  const codes = useUnseen(context);
  return (
    <NewsNote
      closeLabel={say("news.close")}
      onClose={() => {
        void markSeen(context, codes);
      }}
    >
      {codes.length > 0 && <EarnedRow codes={codes} />}
    </NewsNote>
  );
}

function EarnedRow({ codes }: { readonly codes: readonly string[] }): ReactNode {
  const sayCount = useSayCount(rewardsWords);
  // Without a connection the names may not have come yet: the news is worth telling without them too.
  const hasNames = useLaterWords(cabinetWords) === "there";
  const [only] = codes.length === 1 ? codes : [];
  const row = {
    icon: EARNED,
    text: sayCount("news", codes.length),
    onClick: () => {
      openScreen("main.rewards"); // it marks them as seen
    },
  } as const;
  return hasNames && isKnown(only) ? <NamedRow {...row} code={only} /> : <Row {...row} />;
}

interface NamedRowProps extends ComponentProps<typeof Row> {
  readonly code: RewardCode;
}

function NamedRow({ code, ...row }: NamedRowProps): ReactNode {
  const say = useWords(cabinetWords);
  return <Row {...row} note={say(NAME_OF[code])} />;
}

/** A newer version of the app may have kept one that this version has no name for. */
const isKnown = (code: string | undefined): code is RewardCode =>
  code !== undefined && code in NAME_OF;
