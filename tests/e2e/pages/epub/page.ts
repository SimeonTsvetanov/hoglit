// The engine for EPUB in a real browser, whose own streams unpack the books: one promise of the kit at a time. The books
// come from the spec, because the sample shelf is on the disk.
import type { BookFile, OpensBooks, Publication } from "@app/core/contracts";
import { loadTextOpener, OPENER_KIT, valueOf } from "@app/core/contracts/kit";
import { engineEpub } from "@app/engines/epub";

/** Books as text in Base64, because a test can hand only plain values to a page. */
export interface GivenBooks {
  readonly sound: string;
  readonly large: string;
  readonly damaged: string;
}

/** A chapter in this browser. */
export interface SeenChapter {
  readonly html: string;
  /** How many characters the engine has counted in it. */
  readonly counted: number;
  /** The text that this browser finds in its body. */
  readonly text: string;
}

declare global {
  interface Window {
    /** Runs a promise of the kit. Rejects when the engine breaks it. */
    runEpubPromise: (promise: string, books: GivenBooks) => Promise<void>;
    /** Opens a book and returns its title, or the code of the failure. */
    openEpub: (book: string) => Promise<string>;
    /** Reads every chapter as the engine gives it, and as this browser then reads that. */
    readChapters: (book: string) => Promise<readonly SeenChapter[]>;
    /** Opens a book, counts it and reads its chapters. Returns the longest time in ms in which the page could do nothing else. */
    measureLongestWork: (book: string) => Promise<number>;
  }
}

/** Reads a book as the app does: from a `Blob`, which a picked file and a stored file both are. */
function fileOf(book: string): BookFile {
  const blob = new Blob([Uint8Array.from(atob(book), (sign) => sign.charCodeAt(0))]);
  return {
    size: blob.size,
    read: async (from, to) => ({
      ok: true,
      value: new Uint8Array(await blob.slice(from, to).arrayBuffer()),
    }),
  };
}

const opens = findOpener();

function findOpener(): OpensBooks {
  if (engineEpub.opens === undefined) throw new Error("The manifest names no opener.");
  return engineEpub.opens;
}

window.runEpubPromise = async (promise, { sound, large, damaged }) => {
  const check = OPENER_KIT.find((one) => one.promise === promise);
  if (check === undefined) throw new Error(`The kit has no promise "${promise}".`);
  await check.run({
    opens,
    sound: fileOf(sound),
    large: fileOf(large),
    damaged: fileOf(damaged),
    foreign: [fileOf(btoa("Once there was a sea."))],
  });
};

window.openEpub = async (book) => {
  const opened = await (await loadTextOpener(opens)).open(fileOf(book));
  if (!opened.ok) return opened.error.code;
  const { title } = opened.value;
  opened.value.close();
  return title;
};

async function open(book: string): Promise<Publication> {
  return valueOf(await (await loadTextOpener(opens)).open(fileOf(book)), "the book");
}

window.readChapters = async (book) => {
  const opened = await open(book);
  const { chapters } = valueOf(await opened.countOutline(), "the outline");
  const seen: SeenChapter[] = [];
  for (const [number, { characters }] of chapters.entries()) {
    const { html } = valueOf(await opened.loadChapter(number), `chapter ${String(number)}`);
    const { body } = new DOMParser().parseFromString(html, "text/html");
    seen.push({ html, counted: characters, text: body.textContent });
  }
  opened.close();
  return seen;
};

window.measureLongestWork = async (book) => {
  let isDone = false;
  let longest = 0;
  // A message to itself comes back at once, unless something else is at work.
  const { port1, port2 } = new MessageChannel();
  const watching = new Promise<void>((resolve) => {
    let last = performance.now();
    port1.onmessage = () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
      if (isDone) resolve();
      else port2.postMessage(undefined);
    };
    port2.postMessage(undefined);
  });
  const opened = await open(book);
  await opened.countOutline();
  for (let chapter = 0; chapter < opened.chapterCount; chapter += 1) {
    await opened.loadChapter(chapter);
  }
  opened.close();
  isDone = true;
  await watching;
  port1.close();
  return longest;
};
