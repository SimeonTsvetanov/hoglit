// A sentence that is only a sign or a single letter, as people say it: "точка", "бе".
import { nameLetter } from "./letters.ts";

const NAMES: Readonly<Partial<Record<string, string>>> = {
  "...": "многоточие",
  "…": "многоточие",
  ".": "точка",
  ",": "запетая",
  ":": "двоеточие",
  ";": "точка и запетая",
  "!": "удивителна",
  "?": "въпросителна",
  "-": "тире",
  "–": "тире",
  "—": "тире",
  "(": "отваряща скоба",
  ")": "затваряща скоба",
  "[": "отваряща квадратна скоба",
  "]": "затваряща квадратна скоба",
  "{": "отваряща фигурна скоба",
  "}": "затваряща фигурна скоба",
  '"': "кавички",
  "„": "кавички",
  "“": "кавички",
  "”": "кавички",
  "«": "кавички",
  "»": "кавички",
  "'": "апостроф",
  "/": "наклонена черта",
  "\\": "обратна наклонена черта",
  "|": "вертикална черта",
  "*": "звездичка",
  "&": "амперсанд",
  "%": "процент",
  "+": "плюс",
  "=": "равно",
  "#": "диез",
  "@": "кльомба",
  _: "долна черта",
  "~": "тилда",
  $: "долар",
  "€": "евро",
  "<": "по-малко",
  ">": "по-голямо",
  "§": "параграф",
  "№": "номер",
  "°": "градус",
};

/** Returns how such a text is said, or nothing when it is an ordinary one. */
export function sayAlone(text: string): string | undefined {
  if (!/[\p{L}\p{N}]/u.test(text)) {
    const names = (text.match(/\.\.\.|\S/g) ?? []).flatMap((sign) => NAMES[sign] ?? []);
    return names.length > 0 ? names.join(" ") : undefined;
  }
  const letters = text.match(/[\p{L}\p{N}_]/gu) ?? [];
  const isOnlyLetter =
    letters.length === 1 && /^[.,!?…:;"'„“”«»()[\] ]*\p{L}[.,!?…:;"'„“”«»()[\] ]*$/u.test(text);
  return isOnlyLetter ? nameLetter(letters[0]) : undefined;
}
