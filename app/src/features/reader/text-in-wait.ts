// The text of the chapters of a reading, for as long as its book is open.
import type { OpenPages } from "@app/core/contracts";

type ReadText = OpenPages["readText"];

/** Reads texts between `begin` and `end`. Outside of it a question stays without an answer: nobody is there to use one. */
interface TextInWait {
  readonly begin: (pages: Pick<OpenPages, "readText">) => void;
  readonly end: () => void;
  readonly readText: ReadText;
}

/** Creates it. */
export function createTextInWait(): TextInWait {
  let pages: Pick<OpenPages, "readText"> | undefined;
  const never = (): ReturnType<ReadText> => new Promise(() => undefined);
  return {
    begin: (opened) => {
      pages = opened;
    },
    end: () => {
      pages = undefined;
    },
    readText: async (chapter) => {
      const asked = pages;
      if (asked === undefined) return never();
      try {
        const read = await asked.readText(chapter);
        return pages === asked ? read : await never();
      } catch (cause) {
        if (pages !== asked) return never(); // its file was let go in the middle of it
        throw cause;
      }
    },
  };
}
