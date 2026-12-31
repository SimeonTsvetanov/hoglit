// Our own voices in the sheet of the voice: hear them, fetch them, choose one, and let them go again.
import type { MoreVoices, Voice } from "@app/platform/voice";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, Icon } from "../../../shell/look/index.ts";
import { ChoiceRow } from "../../../shell/sound/index.ts";
import {
  fillText,
  useLanguage,
  useSayPercent,
  useWords,
  writeBytes,
} from "../../../shell/words/index.ts";
import type { Aloud } from "../aloud.ts";
import { bringVoices, removeVoices, stopVoices, useOwnVoices } from "../bring-voices.ts";
import { readaloudWords } from "../words.ts";
import "./own-voices.css";

/** The names of the voices, by what the engine calls them. */
const NAMES = {
  woman: "own.woman",
  man: "own.man",
  woman2: "own.woman2",
  man2: "own.man2",
  woman3: "own.woman3",
  man3: "own.man3",
} as const;

const isNamed = (name: string): name is keyof typeof NAMES => Object.hasOwn(NAMES, name);

interface OwnVoicesProps {
  readonly aloud: Aloud;
  readonly more: MoreVoices;
  /** The voice that reads now. */
  readonly chosenId: string | undefined;
}

/** Draws them. Until they are on the device a voice can only be heard, and afterwards be chosen too. */
export function OwnVoices({ aloud, more, chosenId }: OwnVoicesProps): ReactNode {
  const say = useWords(readaloudWords);
  const { areHere, failure } = useOwnVoices(more);
  const sample = useSample(aloud, more);
  return (
    <>
      {areHere !== true && <p className="voice-explained">{say("own.explained")}</p>}
      <ul className="own-voices">
        {more.voices.map((voice) => {
          const name = isNamed(voice.name) ? say(NAMES[voice.name]) : voice.name;
          const isHeard = sample.heardId === voice.id;
          return (
            <li key={voice.id}>
              <button
                type="button"
                className="own-voice-sample"
                aria-label={fillText(say(isHeard ? "own.hush" : "own.hear"), { name })}
                onClick={() => {
                  sample.toggle(voice);
                }}
              >
                <Icon name={isHeard ? "pause" : "play"} />
              </button>
              {areHere === true ? (
                <ChoiceRow
                  text={name}
                  isChosen={voice.id === chosenId}
                  onClick={() => {
                    sample.hush();
                    aloud.choose({ voiceId: voice.id });
                  }}
                />
              ) : (
                <span className="own-voice-name">{name}</span>
              )}
            </li>
          );
        })}
      </ul>
      {areHere !== undefined && <Way aloud={aloud} more={more} />}
      {failure && <FailureNote failure={failure} />}
    </>
  );
}

/** The way onto the device and back. */
function Way({ aloud, more }: Pick<OwnVoicesProps, "aloud" | "more">): ReactNode {
  const say = useWords(readaloudWords);
  const sayPercent = useSayPercent();
  const [language] = useLanguage();
  const { areHere, coming, isSlow } = useOwnVoices(more);
  const size = writeBytes(more.bytes, language);
  const bring = async (): Promise<void> => {
    if (await bringVoices(more)) await aloud.renewVoices();
  };
  const remove = async (): Promise<void> => {
    await removeVoices(more);
    await aloud.renewVoices();
  };
  if (coming !== undefined) {
    return (
      <div className="own-voices-coming">
        <progress value={coming} aria-label={say("own")} />
        {/* In steps of ten, or a screen reader would speak without an end. */}
        <p role="status" className="voice-explained">
          {fillText(say("own.coming"), { percent: sayPercent(Math.floor(coming * 10) * 10) })}
        </p>
        <Button onClick={stopVoices}>{say("own.stop")}</Button>
      </div>
    );
  }
  if (areHere) {
    return <Button onClick={() => void remove()}>{fillText(say("own.remove"), { size })}</Button>;
  }
  return (
    <>
      {isSlow && <p className="voice-explained">{say("own.slow")}</p>}
      <Button kind="main" onClick={() => void bring()}>
        {fillText(say("own.get"), { size })}
      </Button>
    </>
  );
}

/** What plays a few words of a voice. The book is silent meanwhile. */
interface Sample {
  readonly heardId: string | undefined;
  readonly toggle: (voice: Voice) => void;
  readonly hush: () => void;
}

function useSample(aloud: Aloud, more: MoreVoices): Sample {
  const [heardId, setHeardId] = useState<string>();
  const [sound] = useState(() => new Audio());
  useEffect(() => {
    const hush = (): void => {
      setHeardId(undefined);
    };
    sound.addEventListener("ended", hush);
    sound.addEventListener("error", hush);
    return () => {
      sound.pause();
      sound.removeEventListener("ended", hush);
      sound.removeEventListener("error", hush);
    };
  }, [sound]);
  const hush = (): void => {
    sound.pause();
    setHeardId(undefined);
  };
  return {
    heardId,
    hush,
    toggle: (voice) => {
      if (voice.id === heardId) {
        hush();
        return;
      }
      aloud.pause();
      sound.src = more.sampleOf(voice);
      setHeardId(voice.id);
      sound.play().catch((cause: unknown) => {
        console.warn("The sample was not played:", cause);
      });
    },
  };
}
