// What the tests of every engine for texts use, imported as "@app/engines/books/kit": files made of bytes, and the text of a chapter
// as a browser reads it. For tests only.
export {
  fileOf,
  findListLine,
  makeNoise,
  packFiles,
  watchFile,
  type WatchedFile,
} from "./files.ts";
export { followInOneThread, type WorkerStandIn } from "./in-one-thread.ts";
export { bodyOf, chapterOf, outlineOf, textOfBody } from "./written-body.ts";
