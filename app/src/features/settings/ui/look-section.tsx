// The section Look in Settings: the look that follows the day, or one for ever.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import {
  chooseLook,
  LOOK_CHOICES,
  type LookChoice,
  LOOKS,
  Section,
  useLookChoice,
} from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { settingsWords } from "../words.ts";
import { FullScreenChoice } from "./full-screen-choice.tsx";
import "./look-section.css";

/** The keys of the name of each choice, and of what it means. */
const WORDS_OF = {
  automatic: { name: "look.automatic", meaning: "look.automaticMeaning" },
  glass: { name: "look.glass", meaning: "look.glassMeaning" },
  dusk: { name: "look.dusk", meaning: "look.duskMeaning" },
} as const satisfies Record<LookChoice, { readonly name: string; readonly meaning: string }>;

/** Shows a small page for each choice. A press shows the look at once, keeps it, and tells the app once that it is another one. */
export function LookSection({ context }: PartProps): ReactNode {
  const say = useWords(settingsWords);
  const current = useLookChoice();
  const [failure, setFailure] = useState<Failure>();
  const choose = async (next: LookChoice): Promise<void> => {
    setFailure(undefined); // so that the same note, when it comes again, is read out again
    const saved = await chooseLook(context.contextOf("shell.look"), next);
    if (!saved.ok) setFailure(saved.error);
    else if (saved.value.isNew) context.send("look.changed", { look: next });
  };
  return (
    <Section title={say("look.title")}>
      <div className="settings-looks" role="group" aria-label={say("look.title")}>
        {LOOK_CHOICES.map((one) => (
          <button
            key={one}
            type="button"
            className="settings-look"
            aria-pressed={one === current}
            onClick={() => void choose(one)}
          >
            <LookPicture choice={one} />
            {say(WORDS_OF[one].name)}
          </button>
        ))}
      </div>
      <p className="settings-look-meaning">{say(WORDS_OF[current].meaning)}</p>
      {failure && <FailureNote failure={failure} />}
      <FullScreenChoice context={context} />
    </Section>
  );
}

/** A small page in the colours of a look, or half of each. They are its own values: `data-look` sets them for all inside it. */
function LookPicture({ choice }: { readonly choice: LookChoice }): ReactNode {
  const shown = choice === "automatic" ? LOOKS : [choice];
  return (
    <span className="settings-look-picture" aria-hidden="true">
      {shown.map((look) => (
        <span key={look} className="settings-look-page" data-look={look}>
          <span className="settings-look-line" />
          <span className="settings-look-water" />
        </span>
      ))}
    </span>
  );
}
