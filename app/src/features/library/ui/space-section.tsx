// The section of the library in Settings: how much space the books use, and whether the browser has promised to keep them.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { storedFilesPort } from "@app/platform/storage";
import { type ReactNode, useEffect, useState } from "react";
import { isInstalled } from "../../../shell/import/index.ts";
import { FailureNote, type PartProps, useIsTop } from "../../../shell/layers/index.ts";
import { Button, Section } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeBytes } from "../../../shell/words/index.ts";
import { useRemoval } from "../removal.ts";
import { libraryWords } from "../words.ts";

/** What the device answers. */
type Space =
  { readonly bytes: number; readonly isPromised: boolean } | { readonly failure: Failure };

async function measureSpace({ bodyOf }: ModuleContext): Promise<Space> {
  const files = bodyOf(storedFilesPort);
  const [used, isPromised] = await Promise.all([files.countBytes(), files.isPersistent()]);
  return used.ok ? { bytes: used.value, isPromised } : { failure: used.error };
}

/** Says what is true now. "Kept" would be a promise, and only the browser can give one. */
export function SpaceSection({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const [space, setSpace] = useState<Space>();
  const { ended } = useRemoval();
  // A sheet over Settings can add something, or take it away.
  const isTop = useIsTop();
  useEffect(() => {
    let isOver = false;
    void measureSpace(context).then((measured) => {
      if (!isOver) setSpace(measured);
    });
    return () => {
      isOver = true;
    };
  }, [context, ended, isTop]);
  return (
    <Section title={say("space.title")}>
      {space && "failure" in space && <FailureNote failure={space.failure} />}
      {space && "bytes" in space && <SpaceInUse {...space} context={context} />}
    </Section>
  );
}

function SpaceInUse({
  bytes,
  isPromised,
  context,
}: Extract<Space, { readonly bytes: number }> & PartProps): ReactNode {
  const say = useWords(libraryWords);
  const [language] = useLanguage();
  const [answer, setAnswer] = useState<boolean>();
  if (bytes === 0) return <p>{say("space.none")}</p>;
  const ask = async (): Promise<void> => {
    setAnswer(undefined); // so that a second "no" is read out again
    setAnswer(await context.bodyOf(storedFilesPort).askToPersist());
  };
  const isSafe = isPromised || answer === true;
  return (
    <>
      <p>{fillText(say("space.used"), { size: writeBytes(bytes, language) })}</p>
      <p role="status">{say(isSafe ? "space.promised" : "space.notPromised")}</p>
      {!isSafe && (
        <>
          {!isInstalled() && <p>{say("space.install")}</p>}
          <Button onClick={() => void ask()}>{say("space.ask")}</Button>
        </>
      )}
      <p role="status">{answer === false && say("space.refused")}</p>
    </>
  );
}
