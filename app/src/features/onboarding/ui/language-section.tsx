// Choosing the language: the section of this module in Settings, and the one question of the first run.
import { APP_LANGUAGES, type AppLanguage, type Failure } from "@app/core/contracts";
import { type ReactNode, useId, useRef, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { onboardingWords } from "../words.ts";
import "./language-section.css";

/** The key of each language's name. The name is the same in every word file: who lost their way finds their own word. */
const NAME_OF = { en: "language.en", bg: "language.bg" } as const satisfies Record<
  AppLanguage,
  string
>;

/**
 * Shows one button per language. A press changes every word of the app at once (N7) and keeps the choice; when one of
 * the two fails, a note under the buttons says so.
 *
 * It takes nothing from outside, so the first run and Settings show the same section.
 *
 * @example
 * // in module.ts, for Settings
 * settings: () => import("./ui/language-section.tsx").then((file) => file.LanguageSection),
 */
export function LanguageSection(): ReactNode {
  const say = useWords(onboardingWords);
  const [language, choose] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  /** Counts the presses, so that each one can tell whether it is still the last. */
  const presses = useRef(0);
  const titleId = useId();
  const change = async (next: AppLanguage): Promise<void> => {
    const press = ++presses.current;
    // Gone before the new try: a note that comes again is also read out again.
    setFailure(undefined);
    const result = await choose(next);
    // Only the last press tells: an older save may fail late, when a newer choice is kept already.
    if (!result.ok && press === presses.current) setFailure(result.error);
  };
  return (
    <section className="onboarding-section" aria-labelledby={titleId}>
      <h2 className="onboarding-title" id={titleId}>
        {say("language.title")}
      </h2>
      <div className="onboarding-languages">
        {APP_LANGUAGES.map((one) => (
          <Button
            key={one}
            lang={one}
            aria-pressed={one === language}
            onClick={() => void change(one)}
          >
            <span className="onboarding-language">
              {one === language && <ChosenTick />}
              {say(NAME_OF[one])}
            </span>
          </Button>
        ))}
      </div>
      {failure && <FailureNote failure={failure} />}
    </section>
  );
}

/** Shows what is chosen to a reader who cannot tell it by the colour. A screen reader hears it from `aria-pressed`. */
function ChosenTick(): ReactNode {
  return (
    <svg className="onboarding-tick" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 13l5 5L19 7" />
    </svg>
  );
}
