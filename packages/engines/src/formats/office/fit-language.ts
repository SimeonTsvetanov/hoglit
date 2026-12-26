// The language of a document. An office program writes the one that it was set to, and many Bulgarian texts say that they are English.
import { type Content, makeElement, walk } from "@app/engines/books";

/** Languages with Cyrillic letters. */
const CYRILLIC = /^(?:bg|ru|uk|be|sr|mk|kk|ky|mn|tg)\b/i;
/** Letters that Bulgarian does not have, though other languages with Cyrillic ones do. */
const NOT_BULGARIAN = /[ыэёіїєўјљњћђџѓќѕұқғәң]/iu;
/** So many letters tell enough. */
const SAMPLE = 20_000;

/** Returns the named language when the letters of the text can be of it. Cyrillic letters without a foreign one among them are Bulgarian. */
export function fitLanguage(named: string | undefined, blocks: Content): string | undefined {
  let sample = "";
  for (const node of walk(makeElement("", {}, blocks))) {
    if (typeof node === "string") sample += node;
    if (sample.length > SAMPLE) break;
  }
  const cyrillic = sample.match(/\p{Script=Cyrillic}/gu)?.length ?? 0;
  const latin = sample.match(/\p{Script=Latin}/gu)?.length ?? 0;
  const isCyrillic = cyrillic > latin;
  if (named !== undefined && CYRILLIC.test(named) === isCyrillic) return named;
  return isCyrillic && !NOT_BULGARIAN.test(sample) ? "bg" : undefined;
}
