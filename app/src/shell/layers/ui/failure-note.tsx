// How the reader hears of a failure.
import {
  coreContracts,
  ERROR_CODES,
  type ErrorCode,
  errorWordKeys,
  type Failure,
  type ModuleId,
  type WordFiles,
} from "@app/core/contracts";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { type Registry, useRegistry } from "../../registry/index.ts";
import { useAppWords } from "../../words/index.ts";
import { fillFailureText } from "../failure-text.ts";

/** Finds the word files of a module. Core is not in the module list, but it owns codes too. */
function wordsOf(id: ModuleId, { modules }: Registry): WordFiles | undefined {
  return [coreContracts, ...modules].find((module) => module.id === id)?.words;
}

interface FailureNoteProps {
  readonly failure: Failure;
  /**
   * `true` when it stands in a place with `role="status"`, which says it together with what it is about. As an alert of its
   * own it would interrupt that, and one of several notes the other.
   */
  readonly isInStatus?: boolean;
  /** What the reader can do about it here, such as a button "Try again". */
  readonly children?: ReactNode;
}

/**
 * Shows what went wrong and what the reader can do now, in the words of the module that owns the code. When these do not
 * load either, it says that: the words of `WORDS_NOT_LOADED` are there from the start.
 *
 * @example
 * const [failure, setFailure] = useState<Failure>();
 * const save = async (): Promise<void> => {
 *   const result = await storage.change(NOTE, id, () => ({ text }));
 *   setFailure(result.ok ? undefined : result.error);
 * };
 * return <>{failure && <FailureNote failure={failure} />}</>;
 */
export function FailureNote({
  failure,
  isInStatus = false,
  children,
}: FailureNoteProps): ReactNode {
  const { load, subscribe, textsOf, language } = useAppWords();
  const registry = useRegistry();
  // The code and not a yes or no: the next failure in the same note may well have its words.
  const [codeWithoutWords, setCodeWithoutWords] = useState<ErrorCode>();
  const code = failure.code === codeWithoutWords ? "WORDS_NOT_LOADED" : failure.code;
  const files = wordsOf(ERROR_CODES[code], registry);
  const texts = useSyncExternalStore(subscribe, () => files && textsOf(files));
  const languageNow = useSyncExternalStore(subscribe, language);
  useEffect(() => {
    if (files === undefined) return;
    load(files).catch((cause: unknown) => {
      console.error(
        `The words of ${failure.code} did not load, so the note says only that texts are missing. The cause follows; ` +
          `check the connection, then the word files that ${ERROR_CODES[failure.code]} names in its words.ts.`,
        cause,
      );
      setCodeWithoutWords(failure.code);
    });
  }, [files, load, failure.code]);
  const { sentence, nextStep } = errorWordKeys(code);
  const fill = (text = ""): string => fillFailureText(text, failure, languageNow);
  return (
    <div className="layers-note" data-note="" role={isInStatus ? undefined : "alert"}>
      {texts && (
        <>
          <p>{fill(texts[sentence])}</p>
          <p>{fill(texts[nextStep])}</p>
        </>
      )}
      {children}
    </div>
  );
}
