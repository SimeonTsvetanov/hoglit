// Choosing the language: the section of this module in Settings, and the one question of the first run.
import { APP_LANGUAGES, type AppLanguage, type Failure } from "@app/core/contracts";
import { type ReactNode, useRef, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Section, Segments } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { onboardingWords } from "../words.ts";

/** The key of each language's name. The name is the same in every word file: who lost their way finds their own word. */
const NAME_OF = { en: "language.en", bg: "language.bg" } as const satisfies Record<
  AppLanguage,
  string
>;

/**
 * Shows a strip with the languages. A press changes every word of the app at once (N7) and keeps the choice; when one of
 * the two fails, a note under the buttons says so.
 *
 * It takes nothing from outside, so the first run and Settings show the same section.
 *
 * @example
 * <LanguageSection />
 */
export function LanguageSection(): ReactNode {
  const say = useWords(onboardingWords);
  const [language, choose] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  /** Counts the presses, so that each one can tell whether it is still the last. */
  const presses = useRef(0);
  const change = async (next: AppLanguage): Promise<void> => {
    const press = ++presses.current;
    // Gone before the new try: a note that comes again is also read out again.
    setFailure(undefined);
    const result = await choose(next);
    // Only the last press tells: an older save may fail late, when a newer choice is kept already.
    if (!result.ok && press === presses.current) setFailure(result.error);
  };
  return (
    <Section title={say("language.title")}>
      <Segments
        label={say("language.title")}
        choices={APP_LANGUAGES.map((one) => ({ value: one, text: say(NAME_OF[one]), lang: one }))}
        chosen={language}
        onChoose={(next) => void change(next)}
      />
      {failure && <FailureNote failure={failure} />}
    </Section>
  );
}
