// My words: every word that was looked up, the last one first, each with its meaning and the sentence in which it stood.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type KeptWord, wordsInOrder } from "@app/core/lookup";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps, RemovedLine } from "../../../shell/layers/index.ts";
import { Entries, Entry, IconButton } from "../../../shell/look/index.ts";
import { chapterAt, type KnownBooks, openAt, useKnownBooks } from "../../../shell/reading/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { savedWordsOf } from "../saved-words.ts";
import { useSavedWords } from "../use-lookup.ts";
import { lookupWords } from "../words.ts";
import { SaveWords } from "./save-words.tsx";
import "./lookup.css";

/** The part for the slot `notes.words`. */
export function WordsList({ context }: PartProps): ReactNode {
  const say = useWords(lookupWords);
  const sayCount = useSayCount(lookupWords);
  const { state, words, removed, failure } = useSavedWords(context);
  const known = useKnownBooks(context);
  const list = savedWordsOf(context);
  useEffect(
    () => () => {
      list.forgetRemoved();
    },
    [list],
  );
  if (state === "reading" || known === undefined) return null; // for a moment
  const shown = wordsInOrder([...words, ...removed.values()]);
  return (
    <>
      {failure && <FailureNote failure={failure} />}
      {shown.length === 0 && state === "read" && (
        <div className="lookup-none">
          <p>{say("empty")}</p>
          <p>{say("empty.how")}</p>
        </div>
      )}
      {words.length > 0 && (
        <div className="lookup-head">
          <p>{sayCount("count", words.length)}</p>
          <SaveWords context={context} words={wordsInOrder(words)} known={known} />
        </div>
      )}
      {shown.length > 0 && (
        <Entries>
          {shown.map((word) => (
            <li key={word.id}>
              {removed.has(word.id) ? (
                <RemovedLine
                  onUndo={() => list.undo(word.id)}
                  onGone={() => {
                    list.forgetRemoved(word.id);
                  }}
                />
              ) : (
                <WordEntry context={context} word={word} known={known} />
              )}
            </li>
          ))}
        </Entries>
      )}
    </>
  );
}

interface WordEntryProps {
  readonly context: ModuleContext;
  readonly word: KeptWord;
  readonly known: KnownBooks;
}

/** One word. A press leads to its place in the book, as long as that is on the shelf. */
function WordEntry({ context, word, known }: WordEntryProps): ReactNode {
  const say = useWords(lookupWords);
  const [failure, setFailure] = useState<Failure>();
  const book = known.books.get(word.bookId);
  const chapter = chapterAt(word.editionId, word.place, known);
  const shown = word.headword ?? word.word;
  const go = (): void => {
    openAt(word.bookId, word.place);
  };
  return (
    <>
      <Entry
        onClick={book?.isOnShelf === true ? go : undefined}
        aside={
          <IconButton
            icon="remove"
            label={fillText(say("word.remove"), { word: shown })}
            onClick={() => void savedWordsOf(context).remove(word.id).then(setFailure)}
          />
        }
      >
        <span className="lookup-entry">
          <span className="lookup-word" lang={book?.language}>
            {shown}
          </span>
          {word.meaning !== undefined && <span>{word.meaning}</span>}
          {word.sentence !== "" && (
            <span className="lookup-sentence" lang={book?.language}>
              {word.sentence}
            </span>
          )}
          <span className="lookup-place">
            {[book?.title ?? say("noBook"), chapter].filter((text) => text).join(" · ")}
          </span>
        </span>
      </Entry>
      {failure && <FailureNote failure={failure} />}
    </>
  );
}
