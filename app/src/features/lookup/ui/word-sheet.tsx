// The sheet of a word: what the dictionaries say of it, and that it is saved. Without a dictionary it shows how to get one.
import type { Failure } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useEffect, useState } from "react";
import {
  FailureNote,
  type PartProps,
  RemovedLine,
  Seeker,
  type Seeking,
  Sheet,
} from "../../../shell/layers/index.ts";
import { Icon, IconButton, Row, Rows } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { type ChosenWord, chosenWord } from "../chosen-word.ts";
import { TRANSLATE } from "../drawings.ts";
import { savedWordsOf } from "../saved-words.ts";
import { useKeptFocus } from "../use-kept-focus.ts";
import { type Lookup, useLookup, useSavedWords } from "../use-lookup.ts";
import { lookupWords } from "../words.ts";
import { GetDictionary } from "./get-dictionary.tsx";
import { Meanings } from "./meanings.tsx";
import "./lookup.css";

/** Shows the word that was chosen last. */
export function WordSheet({ context }: PartProps): ReactNode {
  const say = useWords(lookupWords);
  const [chosen] = useState(chosenWord);
  if (chosen === undefined) {
    return (
      <Sheet title={say("gone")} isToRead>
        <p>{say("gone.text")}</p>
      </Sheet>
    );
  }
  return <OneWord context={context} chosen={chosen} />;
}

interface OneWordProps extends PartProps {
  readonly chosen: ChosenWord;
}

function OneWord({ context, chosen }: OneWordProps): ReactNode {
  const lookup = useLookup(context, chosen);
  const place = useKeptFocus("heading");
  return (
    <Sheet title={chosen.word} isTall>
      <div ref={place} className="lookup-sheet">
        <Found context={context} chosen={chosen} lookup={lookup} />
        <Elsewhere context={context} word={chosen.word} />
      </div>
    </Sheet>
  );
}

interface FoundProps extends OneWordProps {
  readonly lookup: Lookup;
}

/** What was found, with the hedgehog that looks for it beside the first line. */
function Found({ context, chosen, lookup }: FoundProps): ReactNode {
  const answers = lookup.state === "answered" ? lookup.answers : [];
  return (
    <>
      <div className="seeker-line">
        <Seeker doing={doingOf(lookup)} lookedFor={chosen.word} />
        <FirstLine context={context} chosen={chosen} lookup={lookup} />
      </div>
      {answers.map((answer) => (
        <Meanings key={answer.dictionary.id} answer={answer} word={chosen.word} />
      ))}
      {lookup.state !== "looking" && answers.length === 0 && <GetDictionary context={context} />}
    </>
  );
}

/** Says how the search has ended. */
function FirstLine({ context, chosen: { word }, lookup }: FoundProps): ReactNode {
  const say = useWords(lookupWords);
  if (lookup.state === "looking") return <p role="status">{say("reading")}</p>;
  if (lookup.state === "noDictionary") {
    return (
      <div className="lookup-none">
        <p>{say("none")}</p>
        <p>{say("none.text")}</p>
      </div>
    );
  }
  const { answers, savedId, failure } = lookup;
  return (
    <div>
      {savedId !== undefined && <Saved context={context} id={savedId} word={word} />}
      {failure && <FailureNote failure={failure} />}
      {answers.length === 0 && failure === undefined && (
        <p role="status">{fillText(say("notFound"), { word })}</p>
      )}
    </div>
  );
}

/** What the hedgehog does meanwhile. */
function doingOf(lookup: Lookup): Seeking {
  if (lookup.state === "looking") return "looking";
  if (lookup.state === "noDictionary") return "waiting";
  return lookup.answers.length > 0 ? "found" : "nothing";
}

interface SavedProps extends PartProps {
  readonly id: string;
  readonly word: string;
}

/** Says that the word is in the list, and takes it out again. */
function Saved({ context, id, word }: SavedProps): ReactNode {
  const say = useWords(lookupWords);
  const { words: kept, removed } = useSavedWords(context);
  const words = savedWordsOf(context);
  const [failure, setFailure] = useState<Failure>();
  useEffect(
    () => () => {
      words.forgetRemoved();
    },
    [words],
  );
  if (removed.has(id)) {
    return (
      <RemovedLine
        onUndo={() => words.undo(id)}
        onGone={() => {
          words.forgetRemoved(id);
        }}
      />
    );
  }
  if (kept.every((one) => one.id !== id)) return null; // taken out, and its "Undo" has passed
  return (
    <div className="lookup-saved">
      <p role="status">
        <Icon name="tick" />
        {say("saved")}
      </p>
      <IconButton
        icon="remove"
        label={fillText(say("word.remove"), { word })}
        onClick={() => void words.remove(id).then(setFailure)}
      />
      {failure && <FailureNote failure={failure} />}
    </div>
  );
}

/** Hands the word to another app, such as one that translates. Nothing where the device has no window for that. */
function Elsewhere({ context, word }: PartProps & { readonly word: string }): ReactNode {
  const say = useWords(lookupWords);
  const share = context.bodyOf(filesPort).shareText;
  if (share === undefined) return null;
  return (
    <Rows>
      <Row
        icon={TRANSLATE}
        text={say("translate")}
        onClick={() => {
          share(word).catch((cause: unknown) => {
            console.warn("The word did not go to another app, and the reader sees that:", cause);
          });
        }}
      />
    </Rows>
  );
}
