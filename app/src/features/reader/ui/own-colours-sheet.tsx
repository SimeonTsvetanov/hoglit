// The sheet "Your own colours": the paper and the letters, each with three sliders. Nothing is forbidden; what is hard to read is
// said, and the nearest colours that are not are one press away.
import type { ModuleContext } from "@app/core/contracts";
import {
  contrastOf,
  idOfPair,
  LEAST_CONTRAST,
  nearestReadable,
  type OwnPageColours,
  type PageTones,
  readHex,
  type ReadingSettings,
} from "@app/core/library";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { Button, pageColourFor, pairOf, Segments } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { useOwnPair } from "../own-pair.ts";
import { useOwnColours } from "../use-own-colours.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { PageSample } from "./page-sample.tsx";
import { ToneSliders } from "./tone-sliders.tsx";
import "./own-colours-sheet.css";
import "./text-sheet.css";

/** Changes the colours of the pages of every book. The one that it was opened over shows them at once. */
export function OwnColoursSheet({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const bookId = useBookId();
  const inUse = useTextSettings(context, bookId);
  const { isRead, pair } = useOwnPair(context);
  return (
    <Sheet title={say("own.title")} isTall showsBehind={bookId !== undefined}>
      {inUse && isRead && (
        <Picker
          context={context}
          // What the reader made before, or the page that he looks at.
          start={pairOf(pair ?? pageColourFor(inUse.settings.pageColour))}
          choose={inUse.choose}
        />
      )}
      {inUse?.failure && <FailureNote failure={inUse.failure} />}
    </Sheet>
  );
}

interface PickerProps {
  readonly context: ModuleContext;
  readonly start: OwnPageColours;
  readonly choose: (change: ReadingSettings) => void;
}

const PARTS = [
  { value: "paper", name: "own.paper" },
  { value: "text", name: "own.text" },
] as const;

function Picker({ context, start, choose }: PickerProps): ReactNode {
  const say = useWords(readerWords);
  const { tones, pair, change, failure } = useOwnColours(context, start, choose);
  const [part, setPart] = useState<keyof PageTones>("paper");
  return (
    <div className="reader-picker">
      <PageSample colour={idOfPair(pair)} />
      <Segments
        label={say("own.part")}
        choices={PARTS.map(({ value, name }) => ({ value, text: say(name) }))}
        chosen={part}
        onChoose={setPart}
      />
      <ToneSliders
        tone={tones[part]}
        onChange={(tone) => {
          change({ ...tones, [part]: tone });
        }}
      />
      <Warning
        pair={pair}
        onTakeNearest={() => {
          change(nearestReadable(tones));
        }}
      />
      {failure && <FailureNote failure={failure} />}
    </div>
  );
}

interface WarningProps {
  readonly pair: OwnPageColours;
  readonly onTakeNearest: () => void;
}

/** Says when the letters are hard to read on their paper. It stays in sight, however far the sheet is scrolled. */
function Warning({ pair, onTakeNearest }: WarningProps): ReactNode {
  const say = useWords(readerWords);
  const [language] = useLanguage();
  const contrast = contrastOf(readHex(pair.text), readHex(pair.paper));
  const isHard = contrast < LEAST_CONTRAST;
  // Cut and not rounded: 4.49 is not enough, and "4.5" would say that it is.
  const now = (Math.floor(contrast * 10) / 10).toLocaleString(language);
  const least = LEAST_CONTRAST.toLocaleString(language);
  return (
    <>
      <div className="reader-picker-warning" role="status">
        {isHard && <p>{fillText(say("own.hard"), { now, least })}</p>}
      </div>
      {isHard && <Button onClick={onTakeNearest}>{say("own.nearest")}</Button>}
    </>
  );
}
