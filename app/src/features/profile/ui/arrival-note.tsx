// What the shelf says of the profile: that something has come, or that this device is signed out.
import type { ReactNode } from "react";
import { openScreen, startAnew } from "../../../shell/layers/index.ts";
import { NewsNote, Row } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { forgetNews, useProfile } from "../profile-store.ts";
import { profileWords } from "../words.ts";

/** Other failures, such as no connection, need no word here: the next time goes on from there. */
export function ArrivalNote(): ReactNode {
  const say = useWords(profileWords);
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
  const say = useWords(profileWords);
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
