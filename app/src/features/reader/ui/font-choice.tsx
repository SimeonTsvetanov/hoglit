// The fonts of the sheet "Text". Their names stand in the letters of the app: each in its own would fetch all of them. The page
// above the sheet shows what a font looks like.
import type { ModuleContext } from "@app/core/contracts";
import { type ReactNode, useId } from "react";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { useOwnFonts } from "../own-fonts.ts";
import { READING_FONTS, readingFontFor } from "../reading-fonts.ts";
import { readerWords } from "../words.ts";
import { FontRow } from "./font-row.tsx";
import { OwnFontRows } from "./own-font-rows.tsx";

/** The languages that are written with Cyrillic letters, as a tag begins with them. */
const IN_CYRILLIC = /^(?:be|bg|kk|ky|mk|mn|ru|sr|tg|uk)(?:-|$)/i;

interface FontChoiceProps {
  readonly context: ModuleContext;
  /** As it is stored. */
  readonly chosen: string | undefined;
  /** Whether the book may keep a font of its own. Then a choice can change nothing, and the reader has to know why. */
  readonly isBookFirst: boolean;
  /** The language of the book, when there is one and it is known. */
  readonly bookLanguage: string | undefined;
  readonly onChoose: (font: string) => void;
}

/** Shows the fonts, ours and those of the reader, and marks the chosen one. */
export function FontChoice({
  context,
  chosen,
  isBookFirst,
  bookLanguage = "",
  onChoose,
}: FontChoiceProps): ReactNode {
  const say = useWords(readerWords);
  const [language] = useLanguage();
  const nameId = useId();
  const noteId = useId();
  const own = useOwnFonts(context).fonts.find(({ id }) => id === chosen);
  const now = own === undefined ? readingFontFor(chosen) : undefined;
  const lacksLetters =
    own?.hasCyrillic === false && [language, bookLanguage].some((tag) => IN_CYRILLIC.test(tag));
  return (
    <div
      className="reader-fonts"
      role="group"
      aria-labelledby={nameId}
      aria-describedby={isBookFirst ? noteId : undefined}
    >
      <span id={nameId} className="reader-row-name">
        {say("text.font")}
      </span>
      <OwnFontRows context={context} chosen={chosen} onChoose={onChoose}>
        {READING_FONTS.map(({ id, name }) => (
          <FontRow
            key={id}
            name={name}
            isChosen={id === now?.id}
            onChoose={() => {
              onChoose(id);
            }}
          />
        ))}
      </OwnFontRows>
      <div role="status">
        {lacksLetters && (
          <p className="reader-fonts-note">
            {fillText(say("font.noCyrillic"), { font: own.name })}
          </p>
        )}
      </div>
      {isBookFirst && (
        <p id={noteId} className="reader-fonts-note">
          {say("font.ofBook")}
        </p>
      )}
    </div>
  );
}
