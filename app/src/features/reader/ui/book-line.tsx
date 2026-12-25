// The book as a line: how far it is read, with a mark where each chapter begins, and a handle that leads to another place.
import type { Outline } from "@app/core/contracts";
import { findEntryAt, hasChapters, measureBook, measureLeft } from "@app/core/sessions";
import { type ReactNode, useMemo, useState } from "react";
import { Slider } from "../../../shell/look/index.ts";
import { type OpenBook } from "../../../shell/reading/index.ts";
import { useSayPercent, useWords } from "../../../shell/words/index.ts";
import { placeAtPercent } from "../place-at-percent.ts";
import { placeOfEntry } from "../place-of-entry.ts";
import { readerWords } from "../words.ts";

/** With more marks than this only the outermost entries get one: they would run into each other on a phone. */
const MOST_MARKS = 40;

interface BookLineProps {
  readonly page: OpenBook;
  readonly outline: Outline;
  readonly percent: number;
}

/** Draws the line. While the handle is held, a sign above it says where it would lead. */
export function BookLine({ page, outline, percent }: BookLineProps): ReactNode {
  const say = useWords(readerWords);
  const sayPercent = useSayPercent();
  const [held, setHeld] = useState<number>();
  const marks = useMemo(() => listMarks(outline), [outline]);
  const value = held ?? percent;
  const title = titleAt(outline, value);
  return (
    <>
      <Slider
        label={say("line")}
        valueText={title === "" ? sayPercent(value) : `${sayPercent(value)}, ${title}`}
        max={100}
        step={1}
        value={value}
        marks={marks}
        onHold={setHeld}
        onMove={(at) => {
          page.goTo(placeOfEntry(outline, placeAtPercent(outline, at), outline.countingRule));
        }}
      />
      {held !== undefined && (
        <p className="reader-held" aria-hidden="true">
          {title !== "" && <span>{title}</span>}
          <strong>{sayPercent(held)}</strong>
        </p>
      )}
    </>
  );
}

function titleAt(outline: Outline, percent: number): string {
  const place = placeOfEntry(outline, placeAtPercent(outline, percent), outline.countingRule);
  const entry = findEntryAt(outline, place);
  return entry === undefined ? "" : (outline.contents[entry]?.title ?? "");
}

/** Lists where the chapters begin, in per cent of the book. None for a book without chapters. */
function listMarks(outline: Outline): readonly number[] {
  if (!hasChapters(outline)) return [];
  const { contents } = outline;
  const whole = measureBook(outline).characters;
  const least = Math.min(...contents.map(({ depth }) => depth));
  const marked =
    contents.length > MOST_MARKS ? contents.filter(({ depth }) => depth === least) : contents;
  return marked.flatMap((entry) => {
    const left = measureLeft(outline, placeOfEntry(outline, entry, outline.countingRule));
    return left === undefined || whole === 0 ? [] : [100 - (left.book.characters * 100) / whole];
  });
}
