// The two buttons below the others: the speed and the sleep timer, each with what it is set to.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView } from "../now-listening.ts";
import { playerWords } from "../words.ts";
import { writeClock, writeSpeed } from "../write-time.ts";

/** Opens the sheets "Speed" and "Sleep timer". */
export function MoreButtons({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const [language] = useLanguage();
  const { speed, sleep } = useListeningView(listening);
  return (
    <div className="player-more">
      <Button
        onClick={() => {
          openScreen("sheet.speed");
        }}
      >
        {say("speed")} <span className="player-value">{writeSpeed(speed, language)}</span>
      </Button>
      <Button
        onClick={() => {
          openScreen("sheet.sleep");
        }}
      >
        {say("sleep")}{" "}
        {sleep && (
          <span className="player-value">
            {sleep.until === "time" ? writeClock(sleep.secondsLeft) : say("sleep.on")}
          </span>
        )}
      </Button>
    </div>
  );
}
