// The door of core.text, imported as "@app/core/text". What others may use is named here, one by one.
export {
  COUNTING_RULE,
  countCharacters,
  countedText,
  countWords,
  offsetAfter,
} from "./counting.ts";
export { canSearchFor, prepareTextSearch } from "./find-in-text.ts";
export type { TextPiece, TextSearch } from "./find-in-text.ts";
export { foldText } from "./folded-text.ts";
export { isBulgarianTag, isBulgarianText, isWrongTag } from "./language.ts";
export { coreText } from "./module.ts";
export { splitSentences } from "./sentences.ts";
