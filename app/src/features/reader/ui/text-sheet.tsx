// The sheet "Text": how the pages look. The book lies above it, and each press is seen there at once.
import type { ReadingSettings } from "@app/core/library";
import type { ReactNode } from "react";
import {
  FailureNote,
  type PartProps,
  Sheet,
  useBookId,
  useHasTwoPages,
} from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { LINE_SPACINGS, MARGINS, SIZES, USUAL, usualSize } from "../text-steps.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { FontChoice } from "./font-choice.tsx";
import { PageColours } from "./page-colours.tsx";
import { StepRow } from "./step-row.tsx";
import { YesNoRow } from "./yes-no-row.tsx";
import { WideRows } from "./wide-rows.tsx";
import "./text-sheet.css";

/**
 * Changes the page of the book that it was opened with. Opened without one, as from an address, it changes what a new book
 * begins with.
 */
export function TextSheet({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const inUse = useTextSettings(context, useBookId());
  const isWide = useHasTwoPages();
  return (
    <Sheet title={say("text.title")} showsBehind>
      {inUse && (
        <div className="reader-text">
          <Choices settings={inUse.settings} choose={inUse.choose} />
          {isWide && <WideRows context={context} {...inUse} />}
          {inUse.failure && <FailureNote failure={inUse.failure} />}
        </div>
      )}
    </Sheet>
  );
}

interface ChoicesProps {
  readonly settings: ReadingSettings;
  readonly choose: (change: ReadingSettings) => void;
}

function Choices({ settings, choose }: ChoicesProps): ReactNode {
  return (
    <>
      <PageColours
        chosen={settings.pageColour}
        onChoose={(pageColour) => {
          choose({ pageColour });
        }}
      />
      <FontChoice
        chosen={settings.font}
        isBookFirst={settings.usesPublisherStyle ?? USUAL.usesPublisherStyle}
        onChoose={(font) => {
          choose({ font });
        }}
      />
      <StepRow
        name="text.size"
        less="size.less"
        more="size.more"
        steps={SIZES}
        value={settings.size ?? usualSize()}
        onChoose={(size) => {
          choose({ size });
        }}
      />
      <StepRow
        name="text.lines"
        less="lines.less"
        more="lines.more"
        steps={LINE_SPACINGS}
        value={settings.lineSpacing ?? USUAL.lineSpacing}
        onChoose={(lineSpacing) => {
          choose({ lineSpacing });
        }}
      />
      <StepRow
        name="text.margins"
        less="margins.less"
        more="margins.more"
        steps={MARGINS}
        value={settings.margins ?? USUAL.margins}
        onChoose={(margins) => {
          choose({ margins });
        }}
      />
      <YesNoRow
        isOn={settings.usesPublisherStyle ?? USUAL.usesPublisherStyle}
        onChoose={(usesPublisherStyle) => {
          choose({ usesPublisherStyle });
        }}
      />
    </>
  );
}
