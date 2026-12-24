// The book as a line: how far it is read, with a tick where each chapter begins.
import type { Outline } from "@app/core/contracts";
import { hasChapters, measureBook, measureLeft } from "@app/core/sessions";
import { type ReactNode, useMemo } from "react";
import { placeOfEntry } from "../open-page.ts";

interface ChapterLineProps {
  readonly outline: Outline | undefined;
  readonly percent: number;
}

/** Draws the line. Nobody hears it: the quiet line below says the same in numbers. */
export function ChapterLine({ outline, percent }: ChapterLineProps): ReactNode {
  // Not with every turn: a book can have hundreds of chapters, and they stay where they are.
  const ticks = useMemo(() => listTicks(outline).map((at) => `M${at.toFixed(2)} 0V8`), [outline]);
  return (
    <svg className="reader-chapters" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden>
      <path className="reader-chapters-whole" d="M0 4H100" />
      <path className="reader-chapters-read" d={`M0 4H${String(percent)}`} />
      <path className="reader-chapters-ticks" d={ticks.join("")} />
    </svg>
  );
}

/** Lists where the chapters begin, in per cent of the book. None for a book without chapters. */
function listTicks(outline: Outline | undefined): readonly number[] {
  if (outline === undefined || !hasChapters(outline)) return [];
  const whole = measureBook(outline).characters;
  return outline.contents.flatMap((entry) => {
    const left = measureLeft(outline, placeOfEntry(outline, entry, outline.countingRule));
    return left === undefined || whole === 0 ? [] : [100 - (left.book.characters * 100) / whole];
  });
}
