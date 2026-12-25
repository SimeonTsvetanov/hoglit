// The section of the library in Settings for the folder with the reader's books. Only an app that may read one shows it.
import { type BookFolder, filesPort, type FilesPort } from "@app/platform/files";
import { type ReactNode, useEffect, useState } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { Button, Section } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";

/** What the last press has brought. */
type Outcome =
  | {
      readonly found: number;
      /** Another folder was given back for this one. */
      readonly hasLeft?: boolean;
    }
  | "folder.left"
  | "folder.refused";

/** Lets the reader choose the folder, look into it again and leave it. */
export function FolderSection({ context }: PartProps): ReactNode {
  const files = context.bodyOf(filesPort);
  return files.folder && <ChosenFolder files={files} folder={files.folder} />;
}

interface ChosenFolderProps {
  readonly files: FilesPort;
  readonly folder: BookFolder;
}

function ChosenFolder({ files, folder }: ChosenFolderProps): ReactNode {
  const say = useWords(libraryWords);
  const [name, setName] = useState<string>();
  const [outcome, setOutcome] = useState<Outcome>();
  useEffect(() => {
    folder.name().then(setName, warn);
  }, [folder]);
  /** Does what a button says, and then shows what is true. */
  const press = async (work: () => Promise<Outcome | undefined>): Promise<void> => {
    setOutcome(undefined); // so that the same answer is read out again
    try {
      setOutcome(await work());
      setName(await folder.name());
    } catch (cause: unknown) {
      warn(cause);
      setOutcome("folder.refused");
    }
  };
  const look = async (): Promise<{ readonly found: number }> => {
    const found = await folder.findNew();
    if (found.files.length + found.refused.length > 0) files.handOver(found);
    return { found: found.files.length };
  };
  const choose = async (): Promise<Outcome | undefined> => {
    const before = await folder.name();
    if (!(await folder.choose())) return undefined;
    const hasLeft = before !== undefined && before !== (await folder.name());
    return { ...(await look()), hasLeft };
  };
  const leave = async (): Promise<Outcome> => {
    await folder.leave();
    return "folder.left";
  };
  return (
    <Section title={say("folder.title")}>
      <p>{name === undefined ? say("folder.lead") : fillText(say("folder.chosen"), { name })}</p>
      {name !== undefined && <Button onClick={() => void press(look)}>{say("folder.look")}</Button>}
      <Button onClick={() => void press(choose)}>
        {say(name === undefined ? "folder.choose" : "folder.other")}
      </Button>
      {name !== undefined && (
        <Button onClick={() => void press(leave)}>{say("folder.leave")}</Button>
      )}
      <p role="status">{outcome !== undefined && <OutcomeWords outcome={outcome} />}</p>
    </Section>
  );
}

function OutcomeWords({ outcome }: { readonly outcome: Outcome }): ReactNode {
  const say = useWords(libraryWords);
  if (typeof outcome === "string") return say(outcome);
  const { found, hasLeft } = outcome;
  const words =
    found === 0 ? say("folder.nothing") : fillText(say("folder.found"), { count: String(found) });
  return hasLeft ? [words, say("folder.before")].join(" ") : words;
}

function warn(cause: unknown): void {
  console.warn("The folder for books did not answer:", cause);
}
