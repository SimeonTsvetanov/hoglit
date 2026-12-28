// The list of fonts: ours, and those that the reader has added. These can be taken away, and the last line adds another one.
import type { ModuleContext, Stored } from "@app/core/contracts";
import type { OwnFont } from "@app/core/library";
import { type ReactNode, useEffect, useRef } from "react";
import { FailureNote, usePassingNote } from "../../../shell/layers/index.ts";
import { Button, Icon, IconButton } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { endFontRemoval, takeFontAway, undoFontRemoval, useOwnFonts } from "../own-fonts.ts";
import { useAddFonts } from "../use-add-fonts.ts";
import { readerWords } from "../words.ts";
import { FontRow } from "./font-row.tsx";
import "./own-font-rows.css";

interface OwnFontRowsProps {
  readonly context: ModuleContext;
  /** As it is stored. */
  readonly chosen: string | undefined;
  readonly onChoose: (font: string) => void;
  /** The fonts that come with the app. They stand first in the list. */
  readonly children: ReactNode;
}

/** Draws the list with the button "Add a font" at its end, and what there is to say about both. */
export function OwnFontRows({ context, chosen, onChoose, children }: OwnFontRowsProps): ReactNode {
  const say = useWords(readerWords);
  const { fonts, undoable, failure } = useOwnFonts(context);
  const adding = useAddFonts(context, onChoose);
  const problem = adding.failure ?? failure;
  const addButton = useRef<HTMLButtonElement>(null);
  // Whoever closes the sheet does not wait for "Undo" any more.
  useEffect(
    () => () => {
      void endFontRemoval();
    },
    [],
  );
  return (
    <>
      <div className="reader-fonts-list">
        {children}
        {fonts.map((font) => (
          <div key={font.id} className="reader-own-font">
            <FontRow
              name={font.name}
              isChosen={font.id === chosen}
              onChoose={() => {
                onChoose(font.id);
              }}
            />
            <TakeAway context={context} font={font} />
          </div>
        ))}
        <button
          ref={addButton}
          type="button"
          className="reader-font"
          aria-disabled={adding.isAdding}
          onClick={adding.add}
        >
          <span>{say("font.add")}</span>
          <Icon name="add" />
        </button>
      </div>
      {/* Always there: a screen reader only speaks of what changes in a place it knows already. */}
      <div role="status">
        {adding.isAdding && <p className="reader-fonts-note">{say("font.adding")}</p>}
        {undoable && (
          <UndoNote
            key={undoable.id}
            font={undoable}
            onFocusLost={() => addButton.current?.focus({ preventScroll: true })}
          />
        )}
      </div>
      {problem && (
        // Below the edge of the sheet nobody would look for it.
        <div ref={showWhole}>
          <FailureNote failure={problem} />
        </div>
      )}
    </>
  );
}

interface TakeAwayProps {
  readonly context: ModuleContext;
  readonly font: Stored<OwnFont>;
}

function TakeAway({ context, font }: TakeAwayProps): ReactNode {
  const say = useWords(readerWords);
  return (
    <IconButton
      icon="close"
      label={fillText(say("font.remove"), { font: font.name })}
      onClick={() => {
        takeFontAway(context, font);
      }}
    />
  );
}

function showWhole(note: HTMLElement | null): void {
  note?.scrollIntoView({ block: "nearest" });
}

interface UndoNoteProps {
  readonly font: Stored<OwnFont>;
  /** The note goes and takes the button that has the focus with it. */
  readonly onFocusLost: () => void;
}

/** Offers to bring a font back, for as long as its animation lasts (own-font-rows.css). */
function UndoNote({ font, onFocusLost }: UndoNoteProps): ReactNode {
  const say = useWords(readerWords);
  const undo = useRef<HTMLButtonElement>(null);
  // It passes by itself, and with a touch anywhere else: the font is then gone for good.
  const note = usePassingNote<HTMLDivElement>(() => {
    const hadFocus = note.current?.contains(document.activeElement) === true;
    void endFontRemoval();
    if (hadFocus) onFocusLost();
  });
  useEffect(() => {
    // The button that was pressed has gone with its font.
    if (document.activeElement === document.body) undo.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={note} className="reader-font-gone">
      <p>{fillText(say("font.removed"), { font: font.name })}</p>
      <Button
        ref={undo}
        onClick={() => {
          undoFontRemoval();
          onFocusLost();
        }}
      >
        {say("font.undo")}
      </Button>
    </div>
  );
}
