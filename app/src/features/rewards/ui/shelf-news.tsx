// The quiet note on the shelf when something was earned. It never comes over a page that somebody reads.
import type { ReactNode } from "react";
import { useRewardNameWhenThere } from "../../../shell/emblems/index.ts";
import { openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { NewsNote, Row } from "../../../shell/look/index.ts";
import { useSayCount, useWords } from "../../../shell/words/index.ts";
import { markSeen } from "../mark-seen.ts";
import { useUnseen } from "../use-unseen.ts";
import { rewardsWords } from "../words.ts";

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
  const sayName = useRewardNameWhenThere();
  const [only] = codes.length === 1 ? codes : [];
  return (
    <Row
      icon={EARNED}
      text={sayCount("news", codes.length)}
      note={only === undefined ? undefined : sayName(only)}
      onClick={() => {
        openScreen("main.rewards"); // it marks them as seen
      }}
    />
  );
}
