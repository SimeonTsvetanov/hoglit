// The sheet "Speed": how fast the voice of the recording speaks.
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { SpeedChoices } from "../../../shell/sound/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { playerWords } from "../words.ts";

/** Changes the speed of the open recording, which is heard at once. */
export function SpeedSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  return (
    <Sheet title={say("speed")}>
      {listening === undefined ? <p>{say("nothingOpen")}</p> : <Speed listening={listening} />}
    </Sheet>
  );
}

function Speed({ listening }: { readonly listening: Listening }): ReactNode {
  const { speed } = useListeningView(listening);
  return (
    <SpeedChoices
      speed={speed}
      onChange={(next) => {
        listening.setSpeed(next);
      }}
    />
  );
}
