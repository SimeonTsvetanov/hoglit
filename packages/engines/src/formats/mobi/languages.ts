// The languages of an old book. A new one writes "bg"; an old one has the number that Windows gives to the language.

/** By the lower ten bits of the number, without its country. */
const BY_NUMBER: ReadonlyMap<number, string> = new Map(
  (
    "1:ar 2:bg 3:ca 4:zh 5:cs 6:da 7:de 8:el 9:en 10:es 11:fi 12:fr 13:he 14:hu 15:is 16:it 17:ja 18:ko 19:nl 20:no " +
    "21:pl 22:pt 24:ro 25:ru 26:hr 27:sk 28:sq 29:sv 30:th 31:tr 33:id 34:uk 35:be 36:sl 37:et 38:lv 39:lt 41:fa " +
    "42:vi 43:hy 45:eu 47:mk 54:af 55:ka 57:hi"
  )
    .split(" ")
    .map((pair) => pair.split(":"))
    .map(([number, language = ""]) => [Number(number), language] as const),
);

/** Returns the language of a number of Windows, or `undefined` for one that is rare or none. */
export function languageOf(locale: number): string | undefined {
  // The country is in the higher bits; only Serbian has the number of Croatian and is told by it.
  if (locale === 0xc1a || locale === 0x81a) return "sr";
  return BY_NUMBER.get(locale & 0x3ff);
}
