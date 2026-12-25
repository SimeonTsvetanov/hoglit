// The sheet "Sleep timer": when the sound stops by itself.
import type { ReactNode } from "react";
import { closeScreen, Sheet } from "../../../shell/layers/index.ts";
import { SleepChoices } from "../../../shell/sound/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { playerWords } from "../words.ts";

/** Sets the timer of the open recording. A choice closes the sheet: whoever wants to sleep has one press less. */
export function SleepSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  return (
    <Sheet title={say("sleep")}>
      {listening === undefined ? <p>{say("nothingOpen")}</p> : <Sleep listening={listening} />}
    </Sheet>
  );
}

function Sleep({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const { sleep } = useListeningView(listening);
  return (
    <SleepChoices
      sleep={sleep}
      explained={say("sleep.explained")}
      chapterEnd={say(listening.chapters.length > 1 ? "sleep.chapterEnd" : "sleep.bookEnd")}
      onChoose={(timer) => {
        listening.setSleep(timer);
        closeScreen("sheet.sleep");
      }}
    />
  );
}
