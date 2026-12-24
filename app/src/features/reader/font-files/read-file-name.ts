// What the name of a font file says: "Lora-BoldItalic.woff2" is the bold italic of Lora.
import type { OwnFontFile } from "@app/core/library";

/** The words for a weight. The longer ones come first, because "bold" stands in "semibold" too. */
const WEIGHTS: readonly (readonly [words: RegExp, weight: string])[] = [
  [/(extra|ultra)[ -]?light/i, "200"],
  [/(semi|demi)[ -]?bold/i, "600"],
  [/(extra|ultra)[ -]?bold/i, "800"],
  [/thin|hairline/i, "100"],
  [/light/i, "300"],
  [/medium/i, "500"],
  [/black|heavy/i, "900"],
  [/bold/i, "700"],
];

/** What is no part of the name of a family: the style, the scripts, the version, and what the makers of files add. */
const NO_NAME =
  /[ _-]*(\[.*?\]|\b(v\d+|latin|cyrillic|greek|vietnamese|ext|wght|normal|regular|book|italic|oblique|variable(font)?|webfont|\d{3}(italic)?|(extra|ultra|semi|demi)?[ -]?(light|bold)(italic)?|(thin|hairline|medium|black|heavy)(italic)?)\b)/gi;

/** Reads the name of a file. The family is never empty. */
export function readFileName(fileName: string): Pick<OwnFontFile, "style" | "weight"> & {
  readonly family: string;
} {
  const name = fileName.replace(/\.\w+$/, "").replaceAll("_", "-");
  const [, digits] = /(?:^|-)([1-9]00)(?:italic)?(?=-|$)/i.exec(name) ?? [];
  const family = name.replace(NO_NAME, "").replaceAll("-", " ").trim();
  return {
    family: family === "" ? name : family,
    weight: digits ?? WEIGHTS.find(([words]) => words.test(name))?.[1] ?? "400",
    style: /italic|oblique/i.test(name) ? "italic" : "normal",
  };
}
