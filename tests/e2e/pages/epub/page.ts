// The engine for EPUB in a real browser, whose own streams unpack the books: one promise of the kit at a time. The books
// come from the spec, because the sample shelf is on the disk.
import type { BookFile } from "@app/core/contracts";
import { OPENER_KIT } from "@app/core/contracts/kit";
import { engineEpub } from "@app/engines/epub";

/** Books as text in Base64, because a test can hand only plain values to a page. */
export interface GivenBooks {
  readonly sound: string;
  readonly large: string;
  readonly damaged: string;
}

declare global {
  interface Window {
    /** Runs a promise of the kit. Rejects when the engine breaks it. */
    runEpubPromise: (promise: string, books: GivenBooks) => Promise<void>;
    /** Opens a book and returns its title, or the code of the failure. */
    openEpub: (book: string) => Promise<string>;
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

const { opens } = engineEpub;
if (opens === undefined) throw new Error("The manifest names no opener.");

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
  const opened = await (await opens.opener()).open(fileOf(book));
  if (!opened.ok) return opened.error.code;
  const { title } = opened.value;
  opened.value.close();
  return title;
};
