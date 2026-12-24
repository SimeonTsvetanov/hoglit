// The fonts of the sheet "Text". Their names stand in the letters of the app: each in its own would fetch all of them. The page
// above the sheet shows what a font looks like.
import { type ReactNode, useId } from "react";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { READING_FONTS, readingFontFor } from "../reading-fonts.ts";
import { readerWords } from "../words.ts";

interface FontChoiceProps {
  /** As it is stored. */
  readonly chosen: string | undefined;
  /** Whether the book may keep a font of its own. Then a choice can change nothing, and the reader has to know why. */
  readonly isBookFirst: boolean;
  readonly onChoose: (font: string) => void;
}

/** Shows the fonts and marks the chosen one. */
export function FontChoice({ chosen, isBookFirst, onChoose }: FontChoiceProps): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  const noteId = useId();
  const now = readingFontFor(chosen);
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
      <div className="reader-fonts-names">
        {READING_FONTS.map((font) => (
          <Button
            key={font.id}
            aria-pressed={font === now}
            onClick={() => {
              onChoose(font.id);
            }}
          >
            {font.name}
          </Button>
        ))}
      </div>
      {isBookFirst && (
        <p id={noteId} className="reader-fonts-note">
          {say("font.ofBook")}
        </p>
      )}
    </div>
  );
}
