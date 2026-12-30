// The quiet buttons below the others: the speed, the sleep timer, the sound and the bookmarks, each with what it is set to.
import { AS_RECORDED } from "@app/engines/player";
import type { ReactNode } from "react";
import { openScreen, type ScreenName, useHasScreen } from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { type SleepTimer, writeClock, writeSpeed } from "../../../shell/sound/index.ts";
import { type Say, useLanguage, useWords } from "../../../shell/words/index.ts";
import { MOON, SOUND, SPEED } from "../drawings.ts";
import type { Listening } from "../listening.ts";
import { useListeningView } from "../now-listening.ts";
import { playerWords } from "../words.ts";

/** Each opens its sheet. A plate stands behind what is set to something of its own. */
export function MoreButtons({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const [language] = useLanguage();
  const { speed, sleep, sound } = useListeningView(listening);
  const isAsRecorded = !sound.skipsSilence && sound.louderBy === AS_RECORDED.louderBy;
  return (
    <div className="player-more">
      <Tool
        opens="sheet.speed"
        icon={SPEED}
        text={say("speed")}
        value={writeSpeed(speed, language)}
        isOn={speed !== 1}
      />
      <Tool
        opens="sheet.sleep"
        icon={MOON}
        text={say("sleep")}
        value={sleep && writeSleep(sleep, say)}
        isOn={sleep !== undefined}
      />
      <Tool opens="sheet.sound" icon={SOUND} text={say("sound")} isOn={!isAsRecorded} />
      <Tool
        opens="sheet.notes"
        bookId={listening.about.bookId}
        icon="notes"
        text={say("bookmarks")}
      />
    </div>
  );
}

const writeSleep = (sleep: SleepTimer, say: Say<"sleep.on">): string =>
  sleep.until === "time" ? writeClock(sleep.secondsLeft) : say("sleep.on");

interface ToolProps {
  readonly opens: ScreenName;
  /** The book that the sheet needs to know. */
  readonly bookId?: string;
  readonly icon: IconName;
  readonly text: string;
  readonly value?: string | undefined;
  readonly isOn?: boolean;
}

/** One of them. Without the module that has its sheet it is not there. */
function Tool({ opens, bookId, icon, text, value, isOn = false }: ToolProps): ReactNode {
  if (!useHasScreen(opens)) return null;
  return (
    <button
      type="button"
      className="player-tool"
      data-on={isOn}
      onClick={() => {
        openScreen(opens, { bookId });
      }}
    >
      <Icon name={icon} />
      <span>
        {text} {value !== undefined && <span className="player-value">{value}</span>}
      </span>
    </button>
  );
}
