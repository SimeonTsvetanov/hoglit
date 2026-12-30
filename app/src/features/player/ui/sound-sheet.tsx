// The sheet "Sound": what is done to a recording that was made in a quiet voice or with long pauses.
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { SoundQuestion } from "../../../shell/sound/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { playerWords } from "../words.ts";

/** By how many decibels each answer lifts a quiet voice. */
const LOUDER = { asRecorded: 0, louder: 6, loudest: 12 } as const;

/** Changes the sound of the open recording, which is heard at once. */
export function SoundSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  return (
    <Sheet title={say("sound")}>
      {listening === undefined ? <p>{say("nothingOpen")}</p> : <Sound listening={listening} />}
    </Sheet>
  );
}

function Sound({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const { sound } = useListeningView(listening);
  return (
    <div className="sound-choices">
      <SoundQuestion
        title={say("silence")}
        explained={say("silence.explained")}
        choices={[
          { value: false, text: say("silence.keep") },
          { value: true, text: say("silence.skip") },
        ]}
        chosen={sound.skipsSilence}
        onChoose={(skipsSilence) => {
          listening.setSound({ ...sound, skipsSilence });
        }}
      />
      <SoundQuestion
        title={say("louder")}
        explained={say("louder.explained")}
        choices={[
          { value: LOUDER.asRecorded, text: say("louder.asRecorded") },
          { value: LOUDER.louder, text: say("louder.louder") },
          { value: LOUDER.loudest, text: say("louder.loudest") },
        ]}
        chosen={sound.louderBy}
        onChoose={(louderBy) => {
          listening.setSound({ ...sound, louderBy });
        }}
      />
    </div>
  );
}
