// A few words on a page of a colour, for whoever chooses it without a book above the sheet.
import type { ReactNode } from "react";
import { paintPage, type ShownColour } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { SampleLetters } from "../use-sample-letters.ts";
import { readerWords } from "../words.ts";
import { WarmLight } from "./warm-light.tsx";
import "./page-sample.css";

interface PageSampleProps {
  readonly colour: ShownColour;
  /** How the letters look, when that is chosen here too. */
  readonly letters?: SampleLetters;
  /** How warm the light over it is, in percent, when that is chosen here too. */
  readonly warmLight?: number | undefined;
}

/** Shows everything that has a colour on a page: the text, a link, what is selected, and the quiet line below. */
export function PageSample({ colour, letters, warmLight = 0 }: PageSampleProps): ReactNode {
  const say = useWords(readerWords);
  const paint = (page: HTMLElement | null): void => {
    if (page === null) return;
    paintPage(page, colour);
    page.style.setProperty("--reader-sample-family", letters?.family ?? null);
    page.style.setProperty(
      "--reader-sample-size",
      letters?.size ? `${String(letters.size)}px` : null,
    );
    page.style.setProperty("--reader-sample-lines", letters ? String(letters.lineSpacing) : null);
  };
  return (
    <div className="reader-sample" ref={paint}>
      <p className="reader-sample-text">
        {say("sample.text")} <span className="reader-sample-link">{say("sample.link")}</span>
      </p>
      <p className="reader-sample-line">{fillText(say("chapterEnd.other"), { count: "5" })}</p>
      <WarmLight percent={warmLight} />
    </div>
  );
}
