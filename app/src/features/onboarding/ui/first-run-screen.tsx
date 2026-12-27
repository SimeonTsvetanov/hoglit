// The first run: what a new reader sees before the shelf, one thing at a time.
import { privacyPath } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import type { ReactNode } from "react";
import { Part, type PartProps, Step, StepDots } from "../../../shell/layers/index.ts";
import { Button, TextLink } from "../../../shell/look/index.ts";
import { type AppModule, useRunningModules } from "../../../shell/registry/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { type Steps, useSteps } from "../use-steps.ts";
import { onboardingWords } from "../words.ts";
import { LanguageCorner } from "./language-section.tsx";

/** Finds what a module has for a slot of the first run. A build can leave out the hedgehog, and the profile as well. */
function usePartFor(
  slot: "first-run.picture" | "first-run.name" | "first-run.sign-in" | "first-run.small-print",
) {
  const slotsOf = (of: AppModule) => ("slots" in of ? of.slots : {});
  return useRunningModules()
    .map((of) => ({ of, load: slotsOf(of)[slot] }))
    .find(({ load }) => load !== undefined);
}

/** Asks for the language, then for the name of the hedgehog, then for the first book. */
export function FirstRunScreen({ context }: PartProps): ReactNode {
  const say = useWords(onboardingWords);
  const name = usePartFor("first-run.name");
  const picture = usePartFor("first-run.picture");
  const steps = useSteps(context, name !== undefined);
  const { step, number, count, goOn, goBack } = steps;
  const progress = (
    <StepDots
      number={number}
      count={count}
      label={say("firstRun.progress")
        .replace("{number}", String(number))
        .replace("{count}", String(count))}
    />
  );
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
  readonly progress: ReactNode;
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
  const signIn = usePartFor("first-run.sign-in");
  const smallPrint = usePartFor("first-run.small-print");
  return (
    <Step
      title={say("firstRun.title")}
      // The hedgehog is promised only where it is.
      lead={picture === undefined ? undefined : say("firstRun.lead")}
      progress={progress}
      picture={picture}
      corner={<LanguageCorner />}
      // With a profile in the build its button is the main one, and "without" is the other way.
      next={
        signIn?.load ? (
          <Part
            of={signIn.of}
            load={signIn.load}
            given={{ onDone: steps.goOn }}
            whileLoading={null}
          />
        ) : (
          <Button kind="main" onClick={steps.goOn}>
            {say("firstRun.start")}
          </Button>
        )
      }
      other={signIn && <Button onClick={steps.goOn}>{say("firstRun.without")}</Button>}
      // Whoever wants to know what the app keeps can read it before beginning. The way into a profile has its own words.
      foot={
        smallPrint?.load ? (
          <Part of={smallPrint.of} load={smallPrint.load} whileLoading={null} />
        ) : (
          <TextLink href={privacyPath(language)}>{say("firstRun.privacy")}</TextLink>
        )
      }
    />
  );
}

/** Leads into the file window, or to the empty shelf, which says the same again. */
function BookStep({ context, steps, progress, picture }: PartProps & SharedProps): ReactNode {
  const say = useWords(onboardingWords);
  const files = context.bodyOf(filesPort);
  const pick = async (): Promise<void> => {
    // First of all, or the browser opens no window.
    const picked = await files.pick({ several: true, stay: true });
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
