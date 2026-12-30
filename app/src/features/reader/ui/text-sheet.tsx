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
import { useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { LINE_SPACINGS, MARGINS, SIZES, USUAL, usualSize } from "../text-steps.ts";
import { useBook } from "../use-book.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { FontChoice } from "./font-choice.tsx";
import { PageColours } from "./page-colours.tsx";
import { ChoiceRow } from "./choice-row.tsx";
import { StepRow } from "./step-row.tsx";
import { YesNoRow } from "./yes-no-row.tsx";
import { WarmLightRow } from "./warm-light-row.tsx";
import { WideRows } from "./wide-rows.tsx";
import "./text-sheet.css";

interface TextSheetProps extends PartProps {
  /** Stands for the page of a book when none is open. */
  readonly sample?: (settings: ReadingSettings) => ReactNode;
}

/**
 * Changes the page of the book that it was opened with. Opened without one, as from Settings, it changes what a new book
 * begins with.
 */
export function TextSheet({ context, sample }: TextSheetProps): ReactNode {
  const say = useWords(readerWords);
  const bookId = useBookId();
  const inUse = useTextSettings(context, bookId);
  const isWide = useHasTwoPages();
  const isFixed = useOpenBook(bookId)?.shown.page !== undefined;
  const Rows = isFixed ? PageChoices : Choices;
  return (
    <Sheet title={say(isFixed ? "pages" : "text.title")} showsBehind={bookId !== undefined}>
      {inUse && (
        <div className="reader-text">
          {sample?.(inUse.settings)}
          <ChoiceRow<"pages" | "roll">
            name="text.flow"
            choices={FLOWS}
            chosen={inUse.settings.flow ?? USUAL.flow}
            onChoose={(flow) => {
              inUse.choose({ flow });
            }}
          />
          <Rows context={context} bookId={bookId} {...inUse} />
          {isWide && <WideRows context={context} {...inUse} />}
          {inUse.failure && <FailureNote failure={inUse.failure} />}
        </div>
      )}
    </Sheet>
  );
}

interface ChoicesProps extends PartProps {
  readonly bookId: string | undefined;
  readonly settings: ReadingSettings;
  readonly choose: (change: ReadingSettings) => void;
  readonly show: (change: ReadingSettings) => void;
}

const FLOWS = [
  { value: "pages", name: "flow.pages" },
  { value: "roll", name: "flow.roll" },
] as const;

const FITS = [
  { value: "page", name: "fit.page" },
  { value: "width", name: "fit.width" },
] as const;

/** What can be chosen for pages that are pictures: they have no letters that could be larger. */
function PageChoices({ context, settings, choose, show }: ChoicesProps): ReactNode {
  return (
    <>
      {/* On a roll they are always as wide as the window. */}
      {settings.flow !== "roll" && (
        <ChoiceRow<"page" | "width">
          name="text.fit"
          choices={FITS}
          chosen={settings.fit ?? "page"}
          onChoose={(fit) => {
            choose({ fit });
          }}
        />
      )}
      <PageColours
        context={context}
        chosen={settings.pageColour}
        onChoose={(pageColour) => {
          choose({ pageColour });
        }}
      />
      <WarmLightRow chosen={settings.warmLight} choose={choose} show={show} />
    </>
  );
}

function Choices({ context, bookId, settings, choose, show }: ChoicesProps): ReactNode {
  const book = useBook(context, bookId);
  return (
    <>
      <PageColours
        context={context}
        chosen={settings.pageColour}
        onChoose={(pageColour) => {
          choose({ pageColour });
        }}
      />
      <WarmLightRow chosen={settings.warmLight} choose={choose} show={show} />
      <StepRow
        name="text.size"
        less="size.less"
        more="size.more"
        signs="letters"
        steps={SIZES}
        value={settings.size ?? usualSize()}
        onChoose={(size) => {
          choose({ size });
        }}
      />
      <FontChoice
        context={context}
        bookLanguage={book?.language}
        chosen={settings.font}
        isBookFirst={settings.usesPublisherStyle ?? USUAL.usesPublisherStyle}
        onChoose={(font) => {
          choose({ font });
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
      <Answers settings={settings} choose={choose} />
    </>
  );
}

/** The two questions at the end: whether words are divided at the end of a line, and whether the style of the book is used. */
function Answers({ settings, choose }: Pick<ChoicesProps, "settings" | "choose">): ReactNode {
  return (
    <>
      <YesNoRow
        name="text.hyphens"
        answers={["hyphens.on", "hyphens.off"]}
        isOn={settings.usesHyphens ?? USUAL.usesHyphens}
        onChoose={(usesHyphens) => {
          choose({ usesHyphens });
        }}
      />
      <YesNoRow
        name="text.ownStyle"
        answers={["ownStyle.on", "ownStyle.off"]}
        isOn={settings.usesPublisherStyle ?? USUAL.usesPublisherStyle}
        onChoose={(usesPublisherStyle) => {
          choose({ usesPublisherStyle });
        }}
      />
    </>
  );
}
