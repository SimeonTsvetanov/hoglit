// `pnpm samples:write` puts every book as a file into samples/dist/, for a person who wants to open one: on a phone, in
// another reader app, in a program that checks EPUBs. The folder is not in the repository. Tests do not need it.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ALL_BOOKS } from "./names.ts";
import { readBook } from "./shelf.ts";

const FOLDER = fileURLToPath(new URL("../dist/", import.meta.url));

mkdirSync(FOLDER, { recursive: true });
for (const name of ALL_BOOKS) {
  writeFileSync(`${FOLDER}${name}.epub`, readBook(name));
}
process.stdout.write(`samples: wrote the books into ${FOLDER}\n`);
