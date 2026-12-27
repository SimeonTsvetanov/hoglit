// The first run: what a new reader sees before the shelf, one thing at a time.
import { privacyPath } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import type { ReactNode } from "react";
import {
  Part,
  type PartProps,
  Step,
  useHasScreen,
  openScreen,
} from "../../../shell/layers/index.ts";
import { Button, TextLink } from "../../../shell/look/index.ts";
import { type AppModule, useRunningModules } from "../../../shell/registry/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { type Steps, useSteps } from "../use-steps.ts";
import { onboardingWords } from "../words.ts";
import { LanguageSection } from "./language-section.tsx";

/** Finds what the module of the hedgehog has for a slot of the first run. A build can leave that module out. */
function usePartFor(slot: "first-run.picture" | "first-run.name") {
  const slotsOf = (of: AppModule) => ("slots" in of ? of.slots : {});
  return useRunningModules()
    .map((of) => ({ of, load: slotsOf(of)[slot] }))
    .find(({ load }) => load !== undefined);
}

/** Finds the module that signs a reader in on the first screen. A build can leave it out as well. */
function useSignInPart() {
  const slotsOf = (of: AppModule) => ("slots" in of ? of.slots : {});
  return useRunningModules()
    .map((of) => ({ of, load: slotsOf(of)["first-run.sign-in"] }))
    .find(({ load }) => load !== undefined);
}

/** Asks for the language, then for the name of the hedgehog, then for the first book. */
export function FirstRunScreen({ context }: PartProps): ReactNode {
  const say = useWords(onboardingWords);
  const name = usePartFor("first-run.name");
  const picture = usePartFor("first-run.picture");
  const steps = useSteps(context, name !== undefined);
  const { step, number, count, goOn, goBack } = steps;
  const progress = say("firstRun.progress")
    .replace("{number}", String(number))
    .replace("{count}", String(count));
  const shared: SharedProps = {
    steps,
    progress,
    // Without it nothing is missing that a reader would have to be told.
    picture: picture?.load && (
      <Part of={picture.of} load={picture.load} whileLoading={null} frameNote={() => null} />
    ),
  };
  if (step === undefined) return null; // for a moment: the first step would flash by for a reader who was further
  if (step === "book") return <BookStep key={step} context={context} {...shared} />;
  if (step === "language") return <LanguageStep key={step} {...shared} />;
  return (
    name?.load && (
      <Part
        key={step}
        of={name.of}
        load={name.load}
        given={{ progress, onDone: goOn, onBack: goBack }}
        whileLoading={null}
        frameNote={(note) => (
          <Step
            title={say("firstRun.title")}
            progress={progress}
            onBack={goBack}
            next={<NextButton onClick={goOn} />}
          >
            {note}
          </Step>
        )}
      />
    )
  );
}

interface SharedProps {
  readonly steps: Steps;
  readonly progress: string;
  readonly picture: ReactNode;
}

function NextButton({ onClick }: { readonly onClick: () => void }): ReactNode {
  const say = useWords(onboardingWords);
  return (
    <Button kind="main" onClick={onClick}>
      {say("firstRun.next")}
    </Button>
  );
}

function LanguageStep({ steps, progress, picture }: SharedProps): ReactNode {
  const say = useWords(onboardingWords);
  const [language] = useLanguage();
  // After a backup the first run does not come again, because the backup knows that it is done (docs/SPEC.md S-049).
  const hasWayBack = useHasScreen("sheet.restore");
  const signIn = useSignInPart();
  const goOn = (
    <Button kind={signIn === undefined ? "main" : "plain"} onClick={steps.goOn}>
      {say(signIn === undefined ? "firstRun.start" : "firstRun.without")}
    </Button>
  );
  const already = hasWayBack && (
    <Button
      onClick={() => {
        openScreen("sheet.restore");
      }}
    >
      {say("firstRun.already")}
    </Button>
  );
  return (
    <Step
      // The hedgehog is promised only where it is.
      title={say(picture === undefined ? "firstRun.title" : "firstRun.titleWithCompanion")}
      progress={progress}
      picture={picture}
      // With a profile in the build its button is the main one, and "without" stands beside the other ways.
      next={
        signIn?.load ? (
          <Part
            of={signIn.of}
            load={signIn.load}
            given={{ onDone: steps.goOn }}
            whileLoading={null}
          />
        ) : (
          goOn
        )
      }
      other={
        signIn === undefined ? (
          already || undefined
        ) : (
          <>
            {goOn}
            {already}
          </>
        )
      }
    >
      <LanguageSection />
      {/* Above Start: whoever wants to know what the app keeps can read it before beginning. The way into a profile has its own. */}
      {signIn === undefined && (
        <TextLink href={privacyPath(language)}>{say("firstRun.privacy")}</TextLink>
      )}
    </Step>
  );
}

/** Leads into the file window, or to the empty shelf, which says the same again. */
function BookStep({ context, steps, progress, picture }: PartProps & SharedProps): ReactNode {
  const say = useWords(onboardingWords);
  const files = context.bodyOf(filesPort);
  // A phone that can keep books in a folder asks where they are to live, on the shelf, before the first one is picked.
  const asksPlace = useHasScreen("alert.book-place") && files.folder !== undefined;
  const pick = async (): Promise<void> => {
    if (asksPlace) {
      steps.finish();
      openScreen("alert.book-place");
      return;
    }
    const picked = await files.pick({ several: true }); // first of all, or the browser opens no window
    if (picked.length === 0) return; // it was closed: the question still stands
    steps.finish();
    files.handOver({ files: picked, refused: [] }); // to the shelf, which says what became of each
  };
  return (
    <Step
      title={say("book.title")}
      progress={progress}
      lead={say("book.lead")}
      picture={picture}
      onBack={steps.goBack}
      next={
        <Button kind="main" onClick={() => void pick()}>
          {say("book.add")}
        </Button>
      }
      other={<Button onClick={steps.finish}>{say("book.later")}</Button>}
    />
  );
}
