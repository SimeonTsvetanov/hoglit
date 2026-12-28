// The section of the dictionaries in Settings: which there are, and how one comes and goes.
import { type ReactNode, useEffect } from "react";
import { type PartProps, RemovedLine } from "../../../shell/layers/index.ts";
import { Entries, Entry, IconButton, Section } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useSayCount,
  useWords,
  writeBytes,
} from "../../../shell/words/index.ts";
import { dictionariesOf } from "../dictionaries.ts";
import { useDictionaries } from "../use-lookup.ts";
import { lookupWords } from "../words.ts";
import { GetDictionary } from "./get-dictionary.tsx";
import "./lookup.css";

/** Shows them. One that is removed goes for good when its "Undo" has passed, or when Settings closes before that. */
export function DictionariesSection({ context }: PartProps): ReactNode {
  const say = useWords(lookupWords);
  const sayCount = useSayCount(lookupWords);
  const [language] = useLanguage();
  const { dictionaries, removed } = useDictionaries(context);
  const list = dictionariesOf(context);
  useEffect(() => () => void list.endRemovals(), [list]);
  return (
    <Section title={say("settings.title")}>
      <p>{say("settings.text")}</p>
      {dictionaries.length > 0 && (
        <Entries>
          {dictionaries.map(({ id, name, wordCount, bytes }) => (
            <li key={id}>
              {removed.has(id) ? (
                <RemovedLine
                  onUndo={() => {
                    list.undo(id);
                    return Promise.resolve(undefined);
                  }}
                  onGone={() => void list.endRemovals(id)}
                />
              ) : (
                <Entry
                  aside={
                    <IconButton
                      icon="remove"
                      label={fillText(say("dictionary.remove"), { name })}
                      onClick={() => {
                        list.remove(id);
                      }}
                    />
                  }
                >
                  <span className="lookup-entry">
                    <span className="lookup-word">{name}</span>
                    <span className="lookup-place">
                      {[sayCount("dictionary.note", wordCount), writeBytes(bytes, language)].join(
                        " · ",
                      )}
                    </span>
                  </span>
                </Entry>
              )}
            </li>
          ))}
        </Entries>
      )}
      <GetDictionary context={context} />
    </Section>
  );
}
