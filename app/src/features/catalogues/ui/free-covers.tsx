// The covers of the free books, side by side. More of them come as the reader scrolls: all three thousand at once would stop a phone.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DrawnCover } from "../../../shell/look/index.ts";
import { openFreeBook } from "../chosen-book.ts";
import type { FreeBook } from "../free-book.ts";

/** Two windows of a tablet. */
const STEP = 48;

/** The books of one language, below its name. */
export interface CoverPart {
  readonly title: string;
  readonly books: readonly FreeBook[];
}

/**
 * Draws one part below the other. A part begins only when the one before it is there to its last book: below an endless list it would
 * flee from whoever scrolls. `of` says what was looked for: for something else the covers begin anew.
 */
export function FreeCovers({
  of,
  parts,
}: {
  readonly of: string;
  readonly parts: readonly CoverPart[];
}): ReactNode {
  const { count, end } = useCountBySight(of);
  const all = parts.reduce((sum, { books }) => sum + books.length, 0);
  const seen = parts.map((part, at) => {
    const before = parts.slice(0, at).reduce((sum, { books }) => sum + books.length, 0);
    return { ...part, books: part.books.slice(0, Math.max(0, count - before)) };
  });
  return (
    <>
      {seen
        .filter(({ books }) => books.length > 0)
        .map((part) => (
          <Part key={part.title} {...part} />
        ))}
      {count < all && <div ref={end} className="catalogue-end" />}
    </>
  );
}

function Part({ title, books }: CoverPart): ReactNode {
  return (
    <section className="catalogue-part" aria-label={title}>
      <h2>{title}</h2>
      <ul className="catalogue-books">
        {books.map((book) => (
          <li key={book.id}>
            <button
              type="button"
              className="catalogue-book"
              aria-label={[book.title, book.author].filter((part) => part !== "").join(", ")}
              onClick={() => {
                openFreeBook(book);
              }}
            >
              <CoverOf {...book} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The cover of a free book. We ask no library for its picture: it would then know what the reader only looks at. */
export function CoverOf({ id, title, author, language }: FreeBook): ReactNode {
  return (
    <span className="catalogue-cover">
      <DrawnCover {...{ id, title, language }} authors={author === "" ? [] : [author]} />
    </span>
  );
}

/** Counts further when the end of the covers comes near. For another list it begins anew. */
function useCountBySight(of: string) {
  const [counted, setCounted] = useState({ of, count: STEP });
  const count = counted.of === of ? counted.count : STEP;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setCounted({ of, count: count + STEP });
      },
      { rootMargin: "100%", scrollMargin: "100%" },
    );
    observer.observe(end.current);
    return () => {
      observer.disconnect();
    };
  }, [of, count]);
  return { count, end };
}
