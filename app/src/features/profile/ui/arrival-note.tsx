// What the shelf says of the profile: that something has come, or that this device is signed out.
import type { ReactNode } from "react";
import { openScreen, startAnew } from "../../../shell/layers/index.ts";
import { NewsNote, Row } from "../../../shell/look/index.ts";
import { useLaterWords, useWords } from "../../../shell/words/index.ts";
import { forgetNews, useProfile } from "../profile-store.ts";
import { openedWords } from "../words.ts";

/** Without a connection its texts may be missing. Then the shelf says nothing, for there is no news either. */
export function ArrivalNote(): ReactNode {
  return useLaterWords(openedWords) === "there" && <Note />;
}

/** Other failures, such as no connection, need no word here: the next time goes on from there. */
function Note(): ReactNode {
  const say = useWords(openedWords);
  const { arrived, failure } = useProfile();
  const hasEnded = failure?.code === "SIGN_IN_ENDED";
  return (
    <NewsNote closeLabel={say("news.close")} onClose={forgetNews}>
      {(arrived > 0 || hasEnded) && <ProfileRow hasArrived={arrived > 0} />}
    </NewsNote>
  );
}

/** What has come is told first: the reader signs in again after it. */
function ProfileRow({ hasArrived }: { readonly hasArrived: boolean }): ReactNode {
  const say = useWords(openedWords);
  return hasArrived ? (
    <Row icon="hedgehog" text={say("arrived")} note={say("arrived.show")} onClick={startAnew} />
  ) : (
    <Row
      icon="hedgehog"
      text={say("ended")}
      note={say("ended.note")}
      onClick={() => {
        forgetNews();
        openScreen("main.profile");
      }}
    />
  );
}
