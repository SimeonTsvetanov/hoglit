// The way through the first run: which steps it has here, at which one the reader is, and that it is kept.
import type { ModuleContext } from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { useEffect, useEffectEvent, useState } from "react";
import { useCanImport } from "../../shell/import/index.ts";
import { addBackStep, closeScreen, dropBackStep } from "../../shell/layers/index.ts";
import { FIRST_RUN, type FirstRun } from "./first-run.ts";

/** The steps in their order. The names are kept on the device: never give one another meaning. */
type StepName = "language" | "name" | "book";

/** The way, for the screen that draws it. */
export interface Steps {
  /** Missing until the storage has said where the reader was. */
  readonly step: StepName | undefined;
  /** Counted from 1. */
  readonly number: number;
  readonly count: number;
  /** Leads to the next step, and from the last one to the shelf. */
  readonly goOn: () => void;
  /** Leads to the step before. The Back of the phone does the same. */
  readonly goBack: () => void;
  /** Ends the first run for good and gives way to the shelf. */
  readonly finish: () => void;
}

/** Keeps where the reader is, and waits for nothing: nobody is held here by a storage that is slow or refuses. */
async function keep(context: ModuleContext, now: FirstRun): Promise<void> {
  const fields = (): FirstRun => now;
  const saved = await saveChoice(context.bodyOf(storagePort), {
    kind: FIRST_RUN,
    id: "app",
    fields,
  });
  if (saved.ok) return;
  // Not told to the reader, for whom nothing is lost: the first run only comes again until the storage can write.
  console.warn(
    `The storage did not keep that the first run is ${now.isDone ? "done" : "under way"}, so it comes again at every start ` +
      "until it can. docs/ERRORS.md says what the code means:",
    saved.error,
  );
}

/** Asks the storage once at which step the reader was, and tells it. */
function useKeptStep(context: ModuleContext, tell: (kept: string | undefined) => void): void {
  const begin = useEffectEvent(tell);
  useEffect(() => {
    let isHere = true;
    void context
      .bodyOf(storagePort)
      .read(FIRST_RUN, "app")
      .then((kept) => {
        if (isHere) begin(kept.ok ? kept.value?.step : undefined);
      });
    return () => {
      isHere = false;
    };
  }, [context]);
}

/** The language first, because everything after it is said in it. */
const listSteps = (hasName: boolean, canImport: boolean): readonly StepName[] => [
  "language",
  ...(hasName ? (["name"] as const) : []),
  ...(canImport ? (["book"] as const) : []),
];

/**
 * Leads the reader through the steps that this build has.
 *
 * @param hasName - Whether a module that runs asks for the name of the hedgehog.
 */
export function useSteps(context: ModuleContext, hasName: boolean): Steps {
  const canImport = useCanImport();
  const names = listSteps(hasName, canImport);
  const [step, setStep] = useState<StepName>();
  const at = step === undefined ? 0 : Math.max(names.indexOf(step), 0);
  const show = (next: StepName): void => {
    setStep(next);
    void keep(context, { isDone: false, step: next });
  };
  /** Shows a step that is not the first, so that the Back of the phone leads to the one before it. */
  const addWayBack = (from: number): void => {
    const before = names[from - 1];
    if (before !== undefined) {
      addBackStep(() => {
        show(before);
      });
    }
  };
  const begin = (kept: string | undefined): void => {
    const left = Math.max(
      names.findIndex((name) => name === kept),
      0,
    );
    for (let from = 1; from <= left; from += 1) addWayBack(from);
    setStep(names[left]);
  };
  useKeptStep(context, begin);
  const finish = (): void => {
    closeScreen("main.first-run");
    void keep(context, { isDone: true });
  };
  return {
    step: step === undefined ? undefined : names[at],
    number: at + 1,
    count: names.length,
    goOn: () => {
      const next = names[at + 1];
      if (next === undefined) {
        finish();
        return;
      }
      addWayBack(at + 1);
      show(next);
    },
    goBack: () => {
      const before = names[at - 1];
      if (before === undefined) return;
      dropBackStep();
      show(before);
    },
    finish,
  };
}
