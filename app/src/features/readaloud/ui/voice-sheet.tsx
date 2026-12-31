// The sheet of the voice: how fast it speaks, which one it is, and when it falls silent.
import type { Voice } from "@app/platform/voice";
import { type ReactNode, useId } from "react";
import { closeScreen, Sheet } from "../../../shell/layers/index.ts";
import { ChoiceRow, SleepChoices, SpeedChoices } from "../../../shell/sound/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Aloud } from "../aloud.ts";
import { nameVoices } from "../name-voices.ts";
import { useAloud, useAloudView } from "../now-aloud.ts";
import { readaloudWords } from "../words.ts";
import { AddVoice } from "./add-voice.tsx";
import { OwnVoices } from "./own-voices.tsx";
import "./voice-sheet.css";

/** Changes the voice that reads. What is chosen is heard at once. */
export function VoiceSheet(): ReactNode {
  const say = useWords(readaloudWords);
  const aloud = useAloud();
  return (
    <Sheet title={say("title")}>
      {aloud === undefined ? <p>{say("nothingOpen")}</p> : <Choices aloud={aloud} />}
    </Sheet>
  );
}

function Choices({ aloud }: { readonly aloud: Aloud }): ReactNode {
  const say = useWords(readaloudWords);
  const { language = "", sleep } = useAloudView(aloud);
  const more = aloud.voices.moreFor(language);
  const ownIds = new Set(more?.voices.map(({ id }) => id));
  const voices = aloud.voices.voicesFor(language).filter(({ id }) => !ownIds.has(id));
  return (
    <div className="voice-choices">
      <Choice title={say("speed")}>
        <SpeedChoices
          speed={aloud.voices.speedFor(language)}
          onChange={(speed) => {
            aloud.choose({ speed });
          }}
        />
      </Choice>
      {more && (
        <Choice title={say("own")}>
          <OwnVoices aloud={aloud} more={more} chosenId={aloud.voices.voiceFor(language)?.id} />
        </Choice>
      )}
      <Choice title={say(more ? "own.onDevice" : "voice")}>
        <VoiceRows
          voices={voices}
          chosen={aloud.voices.voiceFor(language)}
          onChoose={(voiceId) => {
            aloud.choose({ voiceId });
          }}
        />
        <p className="voice-explained">
          {say(aloud.voices.canAdd ? "voice.moreHere" : "voice.more")}
        </p>
        <AddVoice aloud={aloud} />
      </Choice>
      <Choice title={say("sleep")}>
        <SleepChoices
          sleep={sleep}
          explained={say("sleep.explained")}
          chapterEnd={say("sleep.chapterEnd")}
          onChoose={(timer) => {
            aloud.setSleep(timer);
            closeScreen("sheet.voice");
          }}
        />
      </Choice>
    </div>
  );
}

interface ChoiceProps {
  readonly title: string;
  readonly children: ReactNode;
}

function Choice({ title, children }: ChoiceProps): ReactNode {
  const titleId = useId();
  return (
    <section className="voice-choice" aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </section>
  );
}

interface VoiceRowsProps {
  readonly voices: readonly Voice[];
  readonly chosen: Voice | undefined;
  readonly onChoose: (voiceId: string) => void;
}

/** One row for each voice that speaks the language of the book. */
function VoiceRows({ voices, chosen, onChoose }: VoiceRowsProps): ReactNode {
  const say = useWords(readaloudWords);
  const [language] = useLanguage();
  const names = nameVoices(voices, {
    language,
    nameOf: (number) => fillText(say("voice.name"), { number: String(number) }),
  });
  if (voices.length === 0) return null;
  return (
    <div className="voice-rows">
      {voices.map(({ id }, index) => (
        <ChoiceRow
          key={id}
          text={names[index] ?? id}
          isChosen={id === chosen?.id}
          onClick={() => {
            onChoose(id);
          }}
        />
      ))}
    </div>
  );
}
