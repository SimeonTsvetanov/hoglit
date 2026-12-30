// Which attributes an element keeps, and what becomes of the old ones that said how something looks.
import type { MarkupAttribute } from "@app/engines/books";
import { OLD_LOOKS } from "./element-names.ts";

/** What any element may have. The two with "data" are the names that a book gives its pictures and links. */
const EVERYWHERE: ReadonlySet<string> = new Set(
  "class title lang dir role aria-label aria-hidden data-picture data-link".split(" "),
);

const WHOLE_NUMBER = /^\d{1,5}$/;

/** What only some elements may have, each with the form of its value. */
const ONLY_AT: Readonly<Record<string, Readonly<Record<string, RegExp>>>> = {
  img: { alt: /^/, width: WHOLE_NUMBER, height: WHOLE_NUMBER },
  td: { colspan: WHOLE_NUMBER, rowspan: WHOLE_NUMBER },
  th: { colspan: WHOLE_NUMBER, rowspan: WHOLE_NUMBER },
  col: { span: WHOLE_NUMBER },
  colgroup: { span: WHOLE_NUMBER },
  ol: { start: /^-?\d{1,5}$/, type: /^[1aAiI]$/, reversed: /^/ },
  li: { value: /^-?\d{1,5}$/ },
};

const LENGTH = /^\d{1,4}(?:%|px)?$/;
const withUnit = (value: string): string => (WHOLE_NUMBER.test(value) ? `${value}px` : value);

/** What an old attribute says in the language of styles. */
const AS_STYLE: Readonly<Record<string, (value: string) => string | undefined>> = {
  align: (value) =>
    /^(?:left|right|center|justify)$/i.test(value)
      ? `text-align:${value.toLowerCase()}`
      : undefined,
  valign: (value) =>
    /^(?:top|middle|bottom|baseline)$/i.test(value)
      ? `vertical-align:${value.toLowerCase()}`
      : undefined,
  width: (value) => (LENGTH.test(value) ? `width:${withUnit(value)}` : undefined),
  height: (value) => (LENGTH.test(value) ? `height:${withUnit(value)}` : undefined),
  color: (value) => (/^(?:#[\da-f]{3,8}|[a-z]+)$/i.test(value) ? `color:${value}` : undefined),
};

/** The old name of an element, and the one that it has now. */
export interface Names {
  readonly old: string;
  readonly now: string;
}

/** Keeps of the attributes of an element what a book may hold today. */
export function tidyAttributes(
  attributes: Iterable<MarkupAttribute>,
  { old, now }: Names,
): Map<string, string> {
  const kept = new Map<string, string>();
  const looks: string[] = [OLD_LOOKS.get(old) ?? ""];
  for (const { prefix, name, value } of attributes) {
    if (prefix !== "" || kept.has(name)) continue;
    const form = ONLY_AT[now]?.[name];
    if (name === "id") {
      if (value !== "") kept.set("id", idToday(value));
    } else if (EVERYWHERE.has(name) ? value.trim() !== "" : form?.test(value) === true) {
      kept.set(name, name === "reversed" ? name : value);
    } else looks.push(AS_STYLE[name]?.(value) ?? "");
  }
  const style = looks.filter((look) => look !== "").join(";");
  return style === "" ? kept : kept.set("style", style);
}

/** An id that every reader of XML takes, and that needs no other writing in an address. */
const SOUND_ID = /^[A-Za-z_][\w.-]*$/;

/** Returns an id as it is written: "7" and "бележка" are none in XML. The same one always becomes the same. */
export function idToday(id: string): string {
  if (SOUND_ID.test(id)) return id;
  const codes = Array.from(id, (character) => (character.codePointAt(0) ?? 0).toString(36));
  return `x-${codes.join("_")}`;
}
