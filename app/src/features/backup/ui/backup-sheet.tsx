// The sheet that saves a backup: what goes into it, how large it is, and one button.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button, Segments } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeBytes } from "../../../shell/words/index.ts";
import { dayOf } from "../day-of.ts";
import { type FilesToChoose, saveFile } from "../save-backup.ts";
import { type Contents, type Packing, useFiles, usePack } from "../use-pack.ts";
import { backupWords } from "../words.ts";
import { ProgressLine } from "./progress-line.tsx";
import "./backup.css";

/** Asks what goes into the file, and saves it. */
export function BackupSheet({ context }: PartProps): ReactNode {
  const say = useWords(backupWords);
  const found = useFiles(context);
  const [contents, setContents] = useState<Contents>("small");
  const files = found !== undefined && "large" in found ? found : undefined;
  const packing = usePack(context, files, contents);
  const hasLarge = files !== undefined && files.large.names.length > 0;
  return (
    <Sheet title={say("save")} isTall>
      <div className="backup-sheet">
        {hasLarge && (
          <Segments
            label={say("contents")}
            choices={[
              { value: "small", text: say("contents.small") },
              { value: "all", text: say("contents.all") },
            ]}
            chosen={contents}
            onChoose={setContents}
          />
        )}
        <WhatGoes contents={contents} files={files} />
        {found !== undefined && "code" in found ? (
          <FailureNote failure={found} />
        ) : (
          <SaveFile key={contents} context={context} packing={packing} />
        )}
        <p className="backup-keep">{say("keep")}</p>
      </div>
    </Sheet>
  );
}

interface WhatGoesProps {
  readonly contents: Contents;
  readonly files: FilesToChoose | undefined;
}

function WhatGoes({ contents, files }: WhatGoesProps): ReactNode {
  const say = useWords(backupWords);
  const [language] = useLanguage();
  if (contents === "small" || files === undefined) return <p>{say("small.text")}</p>;
  const size = fillText(say("all.size"), { size: writeBytes(files.large.bytes, language) });
  return <p>{[say("all.text"), size].join(" ")}</p>;
}

/** The button, which waits until the file is ready, and how it went. */
function SaveFile({ context, packing }: PartProps & { readonly packing: Packing }): ReactNode {
  const say = useWords(backupWords);
  const [language] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  const [savedAs, setSavedAs] = useState<string>();
  if (packing.state === "failed") return <FailureNote failure={packing.failure} />;
  const save = async (): Promise<void> => {
    if (packing.state !== "ready") return;
    const name = `${say("file.name")} ${dayOf(Date.now())}.zip`;
    setFailure(undefined);
    setSavedAs(undefined);
    const saved = await saveFile(context, name, packing.backup);
    if (!saved.ok) setFailure(saved.error);
    else if (saved.value) setSavedAs(name);
  };
  return (
    <div className="backup-act">
      <Button kind="main" disabled={packing.state !== "ready"} onClick={() => void save()}>
        {say("saveFile")}
      </Button>
      <p role="status" className="backup-status">
        {packing.state === "packing" && (
          <ProgressLine
            begins={say("preparing")}
            goesOn={say("preparing.percent")}
            part={packing.part}
          />
        )}
        {packing.state === "ready" &&
          (savedAs === undefined
            ? fillText(say("ready"), { size: writeBytes(packing.backup.size, language) })
            : fillText(say("saved"), { name: savedAs }))}
      </p>
      {failure && <FailureNote failure={failure} />}
    </div>
  );
}
