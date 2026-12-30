// The way of a free book onto the shelf, as the sheet shows it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { useEffect, useRef, useState } from "react";
import { type FetchedBook, fetchBook } from "./fetch-book.ts";
import type { FreeBook } from "./free-book.ts";

/** Where it is. */
export type Way =
  | { readonly at: "there"; readonly failure?: Failure }
  | { readonly at: "coming"; readonly part: number }
  | ({ readonly at: "here" } & FetchedBook);

/** The way, and what begins and ends it. */
interface Fetching {
  readonly way: Way;
  readonly take: () => Promise<void>;
  /** The book stays in its library. */
  readonly stop: () => void;
}

/** Follows it. When the sheet closes, the book stays where it was. */
export function useFetching(context: ModuleContext, book: FreeBook): Fetching {
  const [way, setWay] = useState<Way>({ at: "there" });
  const work = useRef<AbortController>(undefined);
  useEffect(
    () => () => {
      work.current?.abort();
    },
    [],
  );
  const take = async (): Promise<void> => {
    const stopper = new AbortController();
    const { signal } = stopper;
    work.current = stopper;
    setWay({ at: "coming", part: 0 });
    const fetched = await fetchBook(context, book, {
      signal,
      onPart: (part) => {
        if (!signal.aborted) setWay({ at: "coming", part });
      },
    });
    if (signal.aborted) return;
    if (!fetched.ok) setWay({ at: "there", failure: fetched.error });
    else if (fetched.value === undefined) setWay({ at: "there" });
    else setWay({ at: "here", ...fetched.value });
  };
  return {
    way,
    take,
    stop: () => {
      work.current?.abort();
      setWay({ at: "there" });
    },
  };
}
