// The first run: what a new reader sees before the shelf.
import { privacyPath } from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import type { ReactNode } from "react";
import { closeScreen, type PartProps, Screen, useHasScreen } from "../../../shell/layers/index.ts";
import { Button, TextLink, Water } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { FIRST_RUN } from "../first-run.ts";
import { onboardingWords } from "../words.ts";
import { LanguageSection } from "./language-section.tsx";
import "./first-run-screen.css";

/** Asks for the language, then gives way to the shelf that lies below it. */
export function FirstRunScreen({ context }: PartProps): ReactNode {
  const say = useWords(onboardingWords);
  const [language] = useLanguage();
  // Settings can be missing in a build, and the note may not promise a place that is not there.
  const hasSettings = useHasScreen("main.settings");
  const start = async (): Promise<void> => {
    // First of all, and whatever the storage says: nobody waits for a save, and nobody is held here by one that fails.
    closeScreen("main.first-run");
    const saved = await saveChoice(context.bodyOf(storagePort), {
      kind: FIRST_RUN,
      id: "app",
      fields: () => ({ isDone: true }),
    });
    if (!saved.ok) {
      // Not told to the reader, who is on the shelf by now. Nothing is lost, but the first run comes again at every
      // start until the storage can write.
      console.warn(
        "The storage did not keep that the first run is done, so it comes again at every start until it can. " +
          "docs/ERRORS.md says what the code means:",
        saved.error,
      );
    }
  };
  return (
    <Screen title={say("firstRun.title")} hasClose={false}>
      <Water>
        <div>
          <p className="onboarding-lead">{say("firstRun.lead")}</p>
          {hasSettings && <p className="onboarding-note">{say("firstRun.note")}</p>}
        </div>
        {/* TODO(wave 1): here, on the water, sits the hedgehog, and the title is the drawn one (S6). */}
        <div className="onboarding-actions">
          <LanguageSection />
          {/* Above Start: whoever wants to know what the app keeps can read it before beginning. */}
          <TextLink href={privacyPath(language)}>{say("firstRun.privacy")}</TextLink>
          <Button kind="main" onClick={() => void start()}>
            {say("firstRun.start")}
          </Button>
        </div>
      </Water>
    </Screen>
  );
}
