// Openers whose books have wrong links. For the test of the kit only.
import { type BrokenOpener, PROMISES } from "./opener-promises.ts";
import { findingLinks, giving, givingChapters, misleading } from "./wrong-benches.ts";

const { LINKS, UNREADABLE, CLOSED } = PROMISES;

/** Openers of books whose links lead nowhere. */
export const WRONG_ABOUT_LINKS: readonly BrokenOpener[] = [
  {
    fault: "lets a link lead behind the end of its chapter",
    bench: misleading({ charactersBefore: 1000 }),
    breaks: [LINKS],
  },
  {
    fault: "lets a link lead to a chapter that is not there",
    bench: misleading({ chapter: 99 }),
    breaks: [LINKS],
  },
  {
    fault: "takes any name for that of a link",
    bench: findingLinks((findLink) => () => findLink("end")),
    breaks: [LINKS],
  },
  {
    fault: "names a link in single quotes",
    bench: givingChapters(() => ({ html: "<a data-link='end'>" })),
    breaks: [LINKS, UNREADABLE, CLOSED], // because a name that cannot be read cannot be asked of such books either
  },
  {
    fault: "names a link and cannot find it",
    bench: giving(() => ({ findLink: undefined })),
    breaks: [LINKS, UNREADABLE, CLOSED],
  },
];
