// The covers of one language, side by side. More of them come as the reader scrolls: all three thousand at once would stop a phone.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DrawnCover } from "../../../shell/look/index.ts";
import { openFreeBook } from "../chosen-book.ts";
import type { FreeBook } from "../free-book.ts";

/** Two windows of a tablet. */
const STEP = 48;

interface FreeCoversProps {
  readonly title: string;
  readonly books: readonly FreeBook[];
}

/** Draws them below the name of their language. Without a book it draws nothing. */
export function FreeCovers({ title, books }: FreeCoversProps): ReactNode {
  const { count, end } = useCountBySight(books);
  if (books.length === 0) return null;
  return (
    <section className="catalogue-part" aria-label={title}>
      <h2>{title}</h2>
      <ul className="catalogue-books">
        {books.slice(0, count).map((book) => (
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
      {count < books.length && <div ref={end} className="catalogue-end" />}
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
function useCountBySight(books: readonly FreeBook[]) {
  const [counted, setCounted] = useState({ books, count: STEP });
  const count = counted.books === books ? counted.count : STEP;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setCounted({ books, count: count + STEP });
      },
      { rootMargin: "100%", scrollMargin: "100%" },
    );
    observer.observe(end.current);
    return () => {
      observer.disconnect();
    };
  }, [books, count]);
  return { count, end };
}
