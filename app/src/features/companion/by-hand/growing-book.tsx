// The open book of the sheet: the longer somebody has read, the thicker is what lies on its left side.
import type { ReactNode } from "react";

/** So thick are the leaves of both sides together, in the units of the drawing. */
const LEAVES = 26;
/** No side is ever empty. */
const LEAST = 4;
/** One leaf is drawn for so much of the thickness. */
const LEAF = 3;
/** Where the lower edge of the open pages lies, and the outer edges of both. */
const EDGE = { page: 74, left: 14, middle: 100, right: 186 } as const;

const leaves = (thick: number): readonly number[] =>
  Array.from({ length: Math.floor(thick / LEAF) }, (_, at) => EDGE.page + (at + 1) * LEAF);

/** The leaves of one side, seen from below: each line is a little curved, as the pages are. */
function Side({ from, to, thick }: Record<"from" | "to" | "thick", number>): ReactNode {
  const middle = (from + to) / 2;
  const line = (y: number): string =>
    `M${String(from)} ${String(y)}Q${String(middle)} ${String(y - 9)} ${String(to)} ${String(y)}`;
  const under = EDGE.page + thick;
  return (
    <>
      <path
        className="growing-book-leaves"
        d={`${line(EDGE.page)}V${String(under)}Q${String(middle)} ${String(under - 9)} ${String(from)} ${String(under)}Z`}
      />
      <path className="growing-book-lines" d={leaves(thick).map(line).join("")} />
    </>
  );
}

/**
 * Draws it. Only for the eye: the amount stands above it in words.
 *
 * @param share - How much of the most that can be added, from 0 to 1.
 */
export function GrowingBook({ share }: { readonly share: number }): ReactNode {
  const { left, middle, right } = EDGE;
  const read = LEAST + share * LEAVES;
  return (
    <svg className="growing-book" viewBox="0 0 200 112" aria-hidden="true">
      <path
        className="growing-book-cover"
        d="M8 24Q54 10 100 24Q146 10 192 24V108Q146 96 100 108Q54 96 8 108Z"
      />
      <Side from={left} to={middle} thick={read} />
      <Side from={middle} to={right} thick={LEAST + (1 - share) * LEAVES} />
      <path className="growing-book-page" d="M14 18Q57 4 100 18V74Q57 65 14 74Z" />
      <path className="growing-book-page" d="M100 18Q143 4 186 18V74Q143 65 100 74Z" />
      <path
        className="growing-book-text"
        d="M26 27Q57 18 88 27M26 38Q57 29 88 38M26 49Q57 40 88 49M112 27Q143 18 174 27M112 38Q143 29 174 38M112 49Q131 43 150 44"
      />
      <path className="growing-book-ribbon" d="M95 17h10v66l-5-6-5 6z" />
    </svg>
  );
}
