// Short forms in full: "т.е.", "д-р", "ул.".
import { EDGE, pattern, type Rule, stopBefore } from "./rules.ts";

/** What is said instead of a short form. It is looked for as a whole word. */
const FORMS: readonly (readonly [string, string])[] = [
  [String.raw`т\.\s?е\.`, "тоест"],
  [String.raw`т\.\s?нар\.`, "така наречен"],
  [String.raw`и\s?т\.\s?н\.`, "и така нататък"],
  [String.raw`и\s?др\.`, "и други"],
  [String.raw`пр\.\s?н\.\s?е\.`, "преди новата ера"],
  [String.raw`сл\.\s?Хр\.`, "след Христа"],
  [String.raw`пр\.\s?Хр\.`, "преди Христа"],
  [`[дД]-р${EDGE}`, "доктор"],
  [String.raw`проф\.`, "професор"],
  [String.raw`доц\.`, "доцент"],
  [String.raw`инж\.`, "инженер"],
  [String.raw`ул\.`, "улица"],
  [String.raw`бул\.`, "булевард"],
  [String.raw`гр\.`, "град"],
  [String.raw`с\.(?=\s+[А-Я])`, "село"],
  [String.raw`обл\.`, "област"],
  [String.raw`млн\.`, "милиона"],
  [String.raw`млрд\.`, "милиарда"],
  [String.raw`хил\.`, "хиляди"],
  [String.raw`вкл\.`, "включително"],
  [String.raw`напр\.`, "например"],
  [String.raw`стр\.`, "страница"],
  [String.raw`чл\.`, "член"],
  [String.raw`ал\.`, "алинея"],
  [String.raw`ет\.(?=\s)`, "етаж"],
  [String.raw`ап\.(?=\s)`, "апартамент"],
  [String.raw`бл\.(?=\s)`, "блок"],
  [String.raw`вх\.(?=\s)`, "вход"],
];

/** "Б. пр." under a page. Its stop is often that of the sentence. */
const NOTES = [
  [String.raw`пр(?:ев)?`, "преводача"],
  [String.raw`а(?:вт)?`, "автора"],
  [String.raw`р(?:ед)?`, "редактора"],
].map(([who = "", said = ""]): Rule => ({
  find: pattern(String.raw`${EDGE}[бБ](?:ел)?\.\s?${who}\.`),
  say: ({ after }) => `бележка на ${said}${after.trim() === "" ? "." : stopBefore(after)}`,
}));

const MONEY: Readonly<Record<string, string>> = { $: "долара", "€": "евро" };

/** All of them, and the money behind "милиона". */
export const SHORT_FORM_RULES: readonly Rule[] = [
  ...NOTES,
  ...FORMS.map(([form, said]): Rule => ({ find: pattern(EDGE + form), say: () => said })),
  { find: pattern(String.raw`№\s?`), say: () => "номер " },
  {
    find: pattern(
      String.raw`${EDGE}(милиона|милиарда|хиляди|милион|милиард|хиляда)\s?(лв\.|лв${EDGE}|€|\$)`,
    ),
    say: ({ parts: [count = "", sign = ""], after }) =>
      `${count} ${MONEY[sign] ?? "лева"}${sign === "лв." ? stopBefore(after) : ""}`,
  },
];
