// Everything that the server holds about the reader, as a file.
import type { Failure } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { readMyData } from "../profile-store.ts";
import { profileWords } from "../words.ts";

type Step =
  | { readonly is: "idle" | "fetching" }
  | { readonly is: "ready"; readonly text: string }
  | { readonly is: "saved"; readonly name: string }
  | { readonly is: "failed"; readonly failure: Failure };

/** One tap has it from the server, a second saves it: a browser lets a file out only right after a tap. */
export function MyData({ context }: PartProps): ReactNode {
  const say = useWords(profileWords);
  const [step, setStep] = useState<Step>({ is: "idle" });
  const fetchAll = async (): Promise<void> => {
    setStep({ is: "fetching" });
    const held = await readMyData(context);
    setStep(
      typeof held === "string" ? { is: "ready", text: held } : { is: "failed", failure: held },
    );
  };
  const save = async (text: string): Promise<void> => {
    const name = `${say("data.file")} ${new Date().toISOString().slice(0, 10)}.json`;
    const content = new Blob([text], { type: "application/json" });
    const saved = await context.bodyOf(filesPort).save({ name, content });
    if (!saved.ok) setStep({ is: "failed", failure: saved.error });
    else if (saved.value) setStep({ is: "saved", name });
  };
  return (
    <div className="profile-data">
      <p>{say("data.text")}</p>
      <Button
        disabled={step.is === "fetching"}
        onClick={() => void (step.is === "ready" ? save(step.text) : fetchAll())}
      >
        {say(step.is === "ready" ? "data.save" : "data.get")}
      </Button>
      <p role="status">
        {step.is === "fetching" && say("data.fetching")}
        {step.is === "ready" && say("data.ready")}
        {step.is === "saved" && fillText(say("data.saved"), { name: step.name })}
      </p>
      {step.is === "failed" && <FailureNote failure={step.failure} />}
    </div>
  );
}
