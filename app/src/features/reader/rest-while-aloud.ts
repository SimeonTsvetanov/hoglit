// The session of the reader rests while a voice reads the book: then the module that has the voice records its own.
import type { PagesShown } from "@app/core/contracts";
import type { BookSession } from "./record-session.ts";

/** A session that can be handed over to a voice. */
export interface RestingSession extends BookSession {
  /** The voice reads the book from now on, or has ended. */
  readonly readAloud: (isReadAloud: boolean) => void;
  readonly isReadAloud: () => boolean;
}

/** Wraps the session of a book. While the voice reads, neither the turned pages nor the time are told to it. */
export function restWhileAloud(session: BookSession, shown: () => PagesShown): RestingSession {
  let isReadAloud = false;
  let isHidden = false;
  /** What a move or the window tells, unless the voice has the book. */
  const unlessAloud = (tell: () => void): void => {
    if (!isReadAloud) tell();
  };
  return {
    ...session,
    turned: (page) => {
      unlessAloud(() => {
        session.turned(page);
      });
    },
    jumped: (page) => {
      unlessAloud(() => {
        session.jumped(page);
      });
    },
    hide: () => {
      isHidden = true;
      unlessAloud(session.hide);
    },
    show: () => {
      isHidden = false;
      unlessAloud(session.show);
    },
    readAloud: (isAloud) => {
      if (isAloud === isReadAloud) return;
      if (isAloud && !isHidden) session.hide();
      isReadAloud = isAloud;
      if (isAloud) return;
      session.jumped(shown()); // the pages between were heard and not read
      if (!isHidden) session.show();
    },
    isReadAloud: () => isReadAloud,
  };
}
