// The two buttons below the others: the speed and the sleep timer, each with what it is set to.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { MOON, SPEED } from "../drawings.ts";
import type { Listening } from "../listening.ts";
import { useListeningView } from "../now-listening.ts";
import { playerWords } from "../words.ts";
import { writeClock } from "../write-time.ts";
import { writeSpeed } from "../../../shell/sound/index.ts";

/** Opens the sheets "Speed" and "Sleep timer". A plate stands behind what is set to something of its own. */
export function MoreButtons({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const [language] = useLanguage();
  const { speed, sleep } = useListeningView(listening);
  return (
    <div className="player-more">
      <button
        type="button"
        className="player-tool"
        data-on={speed !== 1}
        onClick={() => {
          openScreen("sheet.speed");
        }}
      >
        <Icon name={SPEED} />
        <span>
          {say("speed")} <span className="player-value">{writeSpeed(speed, language)}</span>
        </span>
      </button>
      <button
        type="button"
        className="player-tool"
        data-on={sleep !== undefined}
        onClick={() => {
          openScreen("sheet.sleep");
        }}
      >
        <Icon name={MOON} />
        <span>
          {say("sleep")}{" "}
          {sleep && (
            <span className="player-value">
              {sleep.until === "time" ? writeClock(sleep.secondsLeft) : say("sleep.on")}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
