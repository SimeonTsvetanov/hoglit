// The types beside the copy are written by hand, and no compiler compares them with it. This does, for the names: one that
// is made up or misspelt, or that a newer commit no longer has, is found here and not by the reader. Each list below has to
// name everything that is declared, or it does not compile.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EPUB, EpubArchive, EpubContentsEntry, EpubSection } from "./epub.js";
import type {
  ChapterFrameDocument,
  ChapterLoadEvent,
  Paginator,
  PaginatorSection,
  RelocateEvent,
} from "./paginator.js";

/** Every name that a type has. */
type NamesOf<Type> = Readonly<Record<keyof Type, true>>;
/** Those that a type adds to one of the browser. */
type NamesBeyond<Base, Type> = NamesOf<Omit<Type, keyof Base>>;

/** What stands in the class itself. */
const CALLS_OF_EPUB = {
  destroy: true,
  getCover: true,
  init: true,
  isExternal: true,
  resolveHref: true,
} as const;
const CALLS_OF_PAGINATOR = {
  atEnd: true,
  atStart: true,
  destroy: true,
  goTo: true,
  measure: true,
  next: true,
  open: true,
  page: true,
  pages: true,
  prev: true,
  render: true,
  setStyles: true,
} as const;

/** Everything else, by the file that sets or reads it. */
const NAMES_IN_EPUB = [
  {
    ...CALLS_OF_EPUB,
    dir: true,
    metadata: true,
    pageList: true,
    sections: true,
    toc: true,
  } satisfies NamesOf<EPUB>,
  { getSize: true, loadBlob: true, loadText: true } satisfies NamesOf<EpubArchive>,
  {
    createDocument: true,
    id: true,
    linear: true,
    resolveHref: true,
    size: true,
  } satisfies NamesOf<EpubSection>,
  { href: true, label: true, subitems: true } satisfies NamesOf<Required<EpubContentsEntry>>,
];
const NAMES_IN_PAGINATOR = [
  { ...CALLS_OF_PAGINATOR, anchorFor: true, arrange: true } satisfies NamesBeyond<
    HTMLElement,
    Required<Paginator>
  >,
  { linear: true, load: true, unload: true } satisfies NamesOf<Required<PaginatorSection>>,
  { setBookSheets: true } satisfies NamesBeyond<Document, ChapterFrameDocument>,
  { doc: true, index: true } satisfies NamesOf<ChapterLoadEvent["detail"]>,
  {
    fraction: true,
    index: true,
    range: true,
    reason: true,
    size: true,
  } satisfies NamesOf<Required<RelocateEvent["detail"]>>,
];
/** Why the paginator can send `relocate`. */
const REASONS = {
  anchor: true,
  navigation: true,
  page: true,
  scroll: true,
  selection: true,
  snap: true,
} satisfies Record<NonNullable<RelocateEvent["detail"]["reason"]>, true>;

/** Returns the code of a file beside this one. Vite gives it as a text, for an engine knows no files. */
async function readCode(path: string): Promise<string> {
  const { default: code } = await vi.importActual<{ readonly default: string }>(`${path}?raw`);
  return code;
}

/** Returns the names that the code neither uses, `it.name`, nor gives to an object, `{ name, name: …, name() {} }`. */
function findUnknown(names: readonly object[], code: string): readonly string[] {
  return names
    .flatMap((list) => Object.keys(list))
    .filter((name) => !new RegExp(`[.]${name}\\b|\\b${name}(?:[:,(]| [}])`).test(code));
}

describe("the types of the copied engine", () => {
  const define = vi.fn();

  beforeEach(() => {
    // Node has none of these, and the paginator asks for them the moment it is loaded.
    vi.stubGlobal("HTMLElement", EventTarget);
    vi.stubGlobal("NodeFilter", {});
    vi.stubGlobal("customElements", { define });
  });

  afterEach(() => {
    vi.resetModules();
  });

  it("declare no call that the reader of EPUB does not have", async () => {
    const { EPUB } = await import("./epub.js");

    expect(Object.getOwnPropertyNames(EPUB.prototype)).toEqual(
      expect.arrayContaining(Object.keys(CALLS_OF_EPUB)),
    );
  });

  it("declare no call that the paginator does not have, which is there under the name of its element", async () => {
    const { Paginator } = await import("./paginator.js");

    expect(Object.getOwnPropertyNames(Paginator.prototype)).toEqual(
      expect.arrayContaining(Object.keys(CALLS_OF_PAGINATOR)),
    );
    expect(define).toHaveBeenCalledWith("foliate-paginator", Paginator);
  });

  it.each([
    { file: "./epub.js", names: NAMES_IN_EPUB },
    { file: "./paginator.js", names: NAMES_IN_PAGINATOR },
  ])("declare no name that does not stand in $file", async ({ file, names }) => {
    expect(findUnknown(names, await readCode(file))).toEqual([]);
  });

  it("declare no reason for a new page that the paginator does not give", async () => {
    const code = await readCode("./paginator.js");

    expect(Object.keys(REASONS).filter((reason) => !code.includes(`'${reason}'`))).toEqual([]);
  });

  it("let a listener be used once, be taken away and end with a signal, and tell it what it hears", () => {
    // because every element is an event target, and only the types of the listeners are asked here
    const target: unknown = new EventTarget();
    const paginator = target as Paginator;
    const heard: number[] = [];
    const onLoad = ({ detail }: ChapterLoadEvent): number => heard.push(detail.index);
    const onRelocate = ({ detail }: RelocateEvent): number => heard.push(detail.index);
    const end = new AbortController();
    paginator.addEventListener("load", onLoad, { once: true });
    paginator.addEventListener("relocate", ({ detail }) => heard.push(detail.index), end);
    paginator.addEventListener("relocate", onRelocate);
    paginator.removeEventListener("relocate", onRelocate);
    const send = (type: string, index: number): boolean =>
      paginator.dispatchEvent(new CustomEvent(type, { detail: { index } }));

    send("load", 1);
    send("load", 2);
    send("relocate", 3);
    end.abort();
    send("relocate", 4);

    expect(heard).toEqual([1, 3]);
  });
});
