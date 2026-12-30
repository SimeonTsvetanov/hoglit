// The way of a book into its new file, step by step, as the sheet shows it.
import type { Failure, ModuleContext, Result } from "@app/core/contracts";
import { nameFile } from "@app/core/convert";
import { filesPort } from "@app/platform/files";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { Choice } from "./choice.ts";
import {
  closeSource,
  IS_UNCUT,
  openFromShelf,
  openPicked,
  type SourceBook,
} from "./open-source.ts";
import { type FileWords, type MadeFile, runOrder } from "./run-order.ts";

/** Where the reader is. */
export type Step =
  | { readonly at: "choose"; readonly failure?: Failure | undefined; readonly isUncut?: boolean }
  | { readonly at: "opening" }
  | { readonly at: "ask"; readonly book: SourceBook; readonly failure?: Failure | undefined }
  | { readonly at: "working"; readonly book: SourceBook; readonly part: number }
  | {
      readonly at: "done";
      readonly book: SourceBook;
      readonly made: MadeFile;
      /** The name of the new file. */
      readonly name: string;
      readonly choice: Choice;
    };

/** The step, and what leads to the next one. */
export interface Converting {
  readonly step: Step;
  /** Opens the file window. Call it directly in the handler of a tap. */
  readonly pick: () => Promise<void>;
  readonly take: (bookId: string) => Promise<void>;
  readonly convert: (book: SourceBook, choice: Choice, words: FileWords) => Promise<void>;
  /** Ends a conversion. The book is still there, and can become something else. */
  readonly stop: () => void;
  /** Lets go of the book and asks for another one. */
  readonly startOver: () => void;
}

/** The book in hand, and how another one comes into it. */
interface Holding {
  readonly held: RefObject<SourceBook | undefined>;
  readonly open: (opening: () => Promise<Result<SourceBook | typeof IS_UNCUT>>) => Promise<void>;
  /** Closes the book. What is still being opened comes too late then. */
  readonly letGo: () => void;
}

function useHolding(setStep: (step: Step) => void): Holding {
  const held = useRef<SourceBook>(undefined);
  /** Counts what was asked for: the answer to an older wish comes too late. */
  const wish = useRef(0);
  const letGo = useCallback(() => {
    wish.current += 1;
    if (held.current) closeSource(held.current);
    held.current = undefined;
  }, []);
  const open = useCallback<Holding["open"]>(
    async (opening) => {
      letGo();
      const { current: mine } = wish;
      setStep({ at: "opening" });
      const opened = await opening();
      if (wish.current !== mine) {
        if (opened.ok && opened.value !== IS_UNCUT) closeSource(opened.value);
        return;
      }
      if (!opened.ok) setStep({ at: "choose", failure: opened.error });
      else if (opened.value === IS_UNCUT) setStep({ at: "choose", isUncut: true });
      else {
        held.current = opened.value;
        setStep({ at: "ask", book: opened.value });
      }
    },
    [letGo, setStep],
  );
  return { held, open, letGo };
}

/** Follows it. When the sheet closes, the work stops and the book is closed. */
export function useConverting(context: ModuleContext, bookId: string | undefined): Converting {
  const [step, setStep] = useState<Step>(() =>
    bookId === undefined ? { at: "choose" } : { at: "opening" },
  );
  const { held, open, letGo } = useHolding(setStep);
  const work = useRef<AbortController>(undefined);
  useEffect(() => {
    // After the sheet stands, so that it does not wait for the work.
    const waiting = setTimeout(() => {
      if (bookId !== undefined) void open(() => openFromShelf(context, bookId));
    });
    return () => {
      clearTimeout(waiting);
      work.current?.abort();
      letGo();
    };
  }, [context, bookId, open, letGo]);
  const pick = async (): Promise<void> => {
    // Several, because a recording often comes as a file for each chapter.
    const files = await context.bodyOf(filesPort).pick({ several: true, stay: true });
    if (files.length > 0) await open(() => openPicked(context, files));
  };
  const convert: Converting["convert"] = async (book, choice, words) => {
    const stopper = new AbortController();
    work.current = stopper;
    setStep({ at: "working", book, part: 0 });
    const made = await runOrder(book, { choice, words, signal: stopper.signal }, (part) => {
      if (!stopper.signal.aborted) setStep({ at: "working", book, part });
    });
    if (stopper.signal.aborted) return;
    if (!made.ok) setStep({ at: "ask", book, failure: made.error });
    else if (made.value !== undefined) {
      const name = nameFile({ ...book, mark: words.screen }, choice.target);
      setStep({ at: "done", book, made: made.value, name, choice });
    }
  };
  return {
    step,
    pick,
    convert,
    take: (id) => open(() => openFromShelf(context, id)),
    stop: () => {
      work.current?.abort();
      if (held.current) setStep({ at: "ask", book: held.current });
    },
    startOver: () => {
      letGo();
      setStep({ at: "choose" });
    },
  };
}
