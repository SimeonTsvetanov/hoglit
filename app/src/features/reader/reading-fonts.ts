// The fonts that a reader can choose for the pages. Each is a part of its own that the device keeps when it is first used
// (`keepLater` in app/vite.config.ts), so nothing here may ask for a file before a book is opened, or for one of another font.
//
// The variable files of @fontsource hold every weight. Of each font four come along: Latin and Cyrillic, upright and italic.
// What they lack, such as "ő" or "ѣ", shows in the font of the device.
import type { PageFont, PageFontFile, Result } from "@app/core/contracts";
import loraCyrillicItalic from "@fontsource-variable/lora/files/lora-cyrillic-wght-italic.woff2";
import loraCyrillic from "@fontsource-variable/lora/files/lora-cyrillic-wght-normal.woff2";
import loraLatinItalic from "@fontsource-variable/lora/files/lora-latin-wght-italic.woff2";
import loraLatin from "@fontsource-variable/lora/files/lora-latin-wght-normal.woff2";
import merriweatherCyrillicItalic from "@fontsource-variable/merriweather/files/merriweather-cyrillic-wght-italic.woff2";
import merriweatherCyrillic from "@fontsource-variable/merriweather/files/merriweather-cyrillic-wght-normal.woff2";
import merriweatherLatinItalic from "@fontsource-variable/merriweather/files/merriweather-latin-wght-italic.woff2";
import merriweatherLatin from "@fontsource-variable/merriweather/files/merriweather-latin-wght-normal.woff2";
import sofiaCyrillicItalic from "@fontsource-variable/sofia-sans/files/sofia-sans-cyrillic-wght-italic.woff2";
import sofiaCyrillic from "@fontsource-variable/sofia-sans/files/sofia-sans-cyrillic-wght-normal.woff2";
import sofiaLatinItalic from "@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-italic.woff2";
import sofiaLatin from "@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-normal.woff2";
import sourceCyrillicItalic from "@fontsource-variable/source-serif-4/files/source-serif-4-cyrillic-wght-italic.woff2";
import sourceCyrillic from "@fontsource-variable/source-serif-4/files/source-serif-4-cyrillic-wght-normal.woff2";
import sourceLatinItalic from "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2";
import sourceLatin from "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2";

/** A font that the sheet "Text" offers. */
export interface ReadingFont {
  /** Stands in the stored settings (`font`), so it never changes. */
  readonly id: string;
  /** Its own name, the same in every language. */
  readonly name: string;
  /** The lightest and the boldest weight in its files, as in CSS. */
  readonly weights: string;
  /** The addresses of its files. */
  readonly upright: readonly string[];
  readonly italic: readonly string[];
}

const SOURCE_SERIF: ReadingFont = {
  id: "source-serif",
  name: "Source Serif",
  weights: "200 900",
  upright: [sourceLatin, sourceCyrillic],
  italic: [sourceLatinItalic, sourceCyrillicItalic],
};

/** All of them, in the order of the sheet. The first is the usual one. */
export const READING_FONTS: readonly ReadingFont[] = [
  SOURCE_SERIF,
  {
    id: "merriweather",
    name: "Merriweather",
    weights: "300 900",
    upright: [merriweatherLatin, merriweatherCyrillic],
    italic: [merriweatherLatinItalic, merriweatherCyrillicItalic],
  },
  {
    id: "lora",
    name: "Lora",
    weights: "400 700",
    upright: [loraLatin, loraCyrillic],
    italic: [loraLatinItalic, loraCyrillicItalic],
  },
  {
    id: "sofia-sans",
    name: "Sofia Sans",
    weights: "1 1000",
    upright: [sofiaLatin, sofiaCyrillic],
    italic: [sofiaLatinItalic, sofiaCyrillicItalic],
  },
];

/** The font of the device, for as long as ours is not here. */
export const DEVICE_FONT: PageFont = { name: "serif", files: [] };

/** Tells a font of ours from the id of one that the reader has added. */
export const isOurFont = (stored: string): boolean => READING_FONTS.some(({ id }) => id === stored);

/** Finds the font for a stored setting. Without one, or with one that this version does not know, it is the usual one. */
export function readingFontFor(stored: string | undefined): ReadingFont {
  return READING_FONTS.find(({ id }) => id === stored) ?? SOURCE_SERIF;
}

/** The fonts that were asked for since the app was opened, by id. One that did not come is asked for again. */
const fetched = new Map<string, Promise<Result<PageFont>>>();

/** Brings a font with all its files, from the device when it was used before. */
export function fetchFont(font: ReadingFont): Promise<Result<PageFont>> {
  const fetching = fetched.get(font.id) ?? fetchFiles(font);
  fetched.set(font.id, fetching);
  return fetching;
}

async function fetchFiles({ id, name, weights, upright, italic }: ReadingFont) {
  const fetchAll = (addresses: readonly string[], style: PageFontFile["style"]) =>
    addresses.map(async (address) => ({
      bytes: await fetchBytes(address),
      style,
      weight: weights,
    }));
  try {
    const files = await Promise.all([
      ...fetchAll(upright, "normal"),
      ...fetchAll(italic, "italic"),
    ]);
    return { ok: true, value: { name, files } } as const;
  } catch (cause) {
    fetched.delete(id);
    return { ok: false, error: { code: "FONT_NOT_LOADED", cause } } as const;
  }
}

async function fetchBytes(address: string): Promise<PageFontFile["bytes"]> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`The server answered ${String(answer.status)} for ${address}.`);
  return new Uint8Array(await answer.arrayBuffer());
}
