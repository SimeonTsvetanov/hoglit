// The later parts of the reading fonts, for app/vite.config.ts.
import type { Plugin } from "vite";
import { keepLater } from "./later-parts.ts";

/** The reading fonts, each a part of its own: a reader fetches only the one that he has chosen. A new font is one line here. */
export const READING_FONTS: readonly Plugin[] = [
  keepLater({ name: "font-source-serif", files: /^\/assets\/source-serif-4-/ }),
  keepLater({ name: "font-merriweather", files: /^\/assets\/merriweather-/ }),
  keepLater({ name: "font-lora", files: /^\/assets\/lora-/ }),
  // Its upright letters are those of the app, so they are here from the first visit on.
  keepLater({ name: "font-sofia-sans", files: /^\/assets\/sofia-sans-.*-italic-/ }),
];
