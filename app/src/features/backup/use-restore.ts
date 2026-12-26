// The way of a backup back onto the device, step by step, as the sheet shows it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { useEffect, useState } from "react";
import { startAnew } from "../../shell/layers/index.ts";
import { type GivenBackup, openGiven, restore } from "./restore-backup.ts";

/** Where the reader is. */
export type RestoreStep =
  | { readonly at: "choose"; readonly failure?: Failure | undefined }
  | { readonly at: "opening" }
  | { readonly at: "ask"; readonly given: GivenBackup; readonly failure?: Failure | undefined }
  | { readonly at: "restoring"; readonly part: number | undefined }
  | { readonly at: "done"; readonly damaged: number };

/** The step, and what leads to the next one. */
export interface Restoring {
  readonly step: RestoreStep;
  /** Opens the file window. Call it directly in the handler of a tap. */
  readonly choose: () => Promise<void>;
  readonly start: (given: GivenBackup) => Promise<void>;
}

/** Follows it. Once everything is back, the app begins anew as soon as the sheet closes, in whatever way it does. */
export function useRestore(context: ModuleContext): Restoring {
  const [step, setStep] = useState<RestoreStep>({ at: "choose" });
  const isDone = step.at === "done";
  useEffect(() => (isDone ? startAnew : undefined), [isDone]);
  const choose = async (): Promise<void> => {
    const [file] = await context.bodyOf(filesPort).pick({ several: false });
    if (file === undefined) return; // the window was closed: what was there stays
    setStep({ at: "opening" });
    const opened = await openGiven(file);
    setStep(
      opened.ok ? { at: "ask", given: opened.value } : { at: "choose", failure: opened.error },
    );
  };
  const start = async (given: GivenBackup): Promise<void> => {
    setStep({ at: "restoring", part: undefined });
    const restored = await restore(context, given, (part) => {
      setStep({ at: "restoring", part });
    });
    setStep(
      restored.ok
        ? { at: "done", damaged: restored.value.damaged }
        : { at: "ask", given, failure: restored.error },
    );
  };
  return { step, choose, start };
}
