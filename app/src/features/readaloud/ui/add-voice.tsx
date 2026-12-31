// The button that leads to the voices of the phone, for a book whose language no voice of the phone can read.
import type { ReactNode } from "react";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Aloud } from "../aloud.ts";
import { nameLanguage } from "../name-voices.ts";
import { useAloudView } from "../now-aloud.ts";
import { readaloudWords } from "../words.ts";

interface AddVoiceProps {
  readonly aloud: Aloud;
  readonly kind?: "main" | "plain";
}

/** Names the language, because the list of the phone has every one. Missing where no app may open that list, as in a browser. */
export function AddVoice({ aloud, kind = "plain" }: AddVoiceProps): ReactNode {
  const say = useWords(readaloudWords);
  const [appLanguage] = useLanguage();
  const { language: bookLanguage = "" } = useAloudView(aloud);
  if (!aloud.voices.canAdd) return null;
  const language = nameLanguage(bookLanguage, appLanguage);
  return (
    <Button
      kind={kind}
      onClick={() => {
        void aloud.addVoice();
      }}
    >
      {language === undefined ? say("voice.add") : fillText(say("voice.addLanguage"), { language })}
    </Button>
  );
}
