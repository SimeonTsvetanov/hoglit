// The two ways to a dictionary: ours, and a file of the reader. For the sheet of a word and for Settings.
import type { ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import type { ReactNode } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Row, Rows } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useSayPercent,
  useWords,
  writeBytes,
} from "../../../shell/words/index.ts";
import { dictionariesOf } from "../dictionaries.ts";
import { GET } from "../drawings.ts";
import { ENGLISH_BYTES, isEnglish } from "../english.ts";
import { useKeptFocus } from "../use-kept-focus.ts";
import { useDictionaries } from "../use-lookup.ts";
import { lookupWords } from "../words.ts";

/** Draws them, and how far the dictionary is that is just coming. */
export function GetDictionary({ context }: { readonly context: ModuleContext }): ReactNode {
  const say = useWords(lookupWords);
  const [language] = useLanguage();
  const { dictionaries, removed, adding, failure } = useDictionaries(context);
  const list = dictionariesOf(context);
  const place = useKeptFocus("here");
  const hasEnglish = dictionaries.some((one) => isEnglish(one) && !removed.has(one.id));
  const pick = async (): Promise<void> => {
    const files = await context.bodyOf(filesPort).pick({ several: true });
    if (files.length > 0) await list.add(files);
  };
  return (
    <>
      {adding === undefined && (
        <Rows>
          {!hasEnglish && (
            <Row
              icon={GET}
              text={say("english")}
              note={fillText(say("english.note"), { size: writeBytes(ENGLISH_BYTES, language) })}
              onClick={() => void list.addEnglish()}
            />
          )}
          <Row icon="add" text={say("file")} note={say("file.note")} onClick={() => void pick()} />
        </Rows>
      )}
      {/* Always there: a screen reader only speaks of what changes in a place it knows already. */}
      <div ref={place} tabIndex={-1} role="status" className="lookup-status">
        {adding !== undefined && <Coming adding={adding} />}
      </div>
      {failure && <FailureNote failure={failure} />}
    </>
  );
}

function Coming({ adding }: { readonly adding: number | "reading" }): ReactNode {
  const say = useWords(lookupWords);
  const sayPercent = useSayPercent();
  if (adding === "reading") return <p className="lookup-coming">{say("adding")}</p>;
  // In steps of ten, or a screen reader would speak without an end.
  const percent = sayPercent(Math.floor(adding * 10) * 10);
  return <p className="lookup-coming">{fillText(say("english.coming"), { percent })}</p>;
}
