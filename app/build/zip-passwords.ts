// Leaves the part of zip.js that opens files with a password out of the build: `openArchive` of engine.books refuses such a
// book before it reads a file of it. zip.js has no entrance without this part, and it would come with the first visit.
import type { Plugin } from "vite";

/** The two files of zip.js that know passwords, and what others import from each. */
const PASSWORD_FILES = new Map([
  ["aes-crypto-stream.js", ["AESDecryptionStream", "AESEncryptionStream", "setAESEngine"]],
  ["zip-crypto-stream.js", ["ZipCryptoDecryptionStream", "ZipCryptoEncryptionStream"]],
]);

/**
 * Puts a class that only throws in the place of each password class of zip.js. Fails the build when zip.js no longer has the
 * two files, so that nobody believes they are left out while they came back under another name.
 */
export function leaveOutZipPasswords(): Plugin {
  const found = new Set<string>();
  let hasZip = false; // a build without the engine of EPUB books has none
  return {
    name: "zip-passwords",
    apply: "build",
    buildStart: () => {
      found.clear();
      hasZip = false;
    },
    load(id) {
      hasZip ||= id.includes("/zip.js/lib/");
      const file = /\/zip\.js\/lib\/core\/streams\/([\w-]+\.js)$/.exec(id)?.[1] ?? "";
      const names = PASSWORD_FILES.get(file);
      if (names === undefined) return undefined;
      found.add(file);
      return { code: names.map(writeRefusal).join("\n"), moduleSideEffects: false };
    },
    buildEnd(error) {
      if (error !== undefined || !hasZip || found.size === PASSWORD_FILES.size) return;
      this.error(
        "zip.js has other files for passwords now. Correct the list in app/build/zip-passwords.ts.",
      );
    },
  };
}

/** Works for `new` and for a plain call: `setAESEngine` is a function, the others are classes. */
function writeRefusal(name: string): string {
  return `export function ${name}() { throw new Error("This build opens no ZIP file with a password: ${name}."); }`;
}
