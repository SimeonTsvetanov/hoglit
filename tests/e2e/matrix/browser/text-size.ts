// The check "textSize": letters grow when the reader asks the browser for larger ones (WCAG 2.2 AA, 1.4.4).
import { type Drawn, linesOf } from "./drawn.ts";

/** Finds each text whose size is written in pixels: it stays small at every setting of the reader. */
export function findFixedText(screen: Element): readonly string[] {
  const lines = linesOf(screen);
  const usual = lines.map(sizeOf);
  const { style } = document.documentElement;
  const before = style.fontSize;
  style.fontSize = "200%";
  const larger = lines.map(sizeOf);
  style.fontSize = before;
  return lines.flatMap(({ name }, index) =>
    larger[index] === usual[index]
      ? [
          `${name} stays ${String(usual[index])} px high when the reader asks for larger letters. ` +
            `Take a size of design/tokens.css, or write it in rem.`,
        ]
      : [],
  );
}

function sizeOf({ element }: Drawn): number {
  return Number.parseFloat(getComputedStyle(element).fontSize);
}
