// The files of the website that no text goes into: styles, fonts and pictures. Path on the website ← path in the
// repository. A new picture is one line here.
const FONT_PACKAGE = "node_modules/@fontsource-variable/sofia-sans";

/**
 * The style files, joined in this order into the one that the website loads. The first two are the app's own: they
 * bring every colour, corner, space and letter size, and a test holds that the website adds none.
 */
export const STYLE_SOURCES: readonly string[] = [
  "design/tokens.css",
  "app/src/shell/look/looks/glass.css",
  "site/styles/fonts.css",
  "site/styles/site.css",
];

/** Files copied as they are. */
export const COPIED_FILES: Readonly<Record<string, string>> = {
  "fonts/latin.woff2": `${FONT_PACKAGE}/files/sofia-sans-latin-wght-normal.woff2`,
  "fonts/cyrillic.woff2": `${FONT_PACKAGE}/files/sofia-sans-cyrillic-wght-normal.woff2`,
  // The licence of the font asks to travel with it.
  "fonts/licence.txt": `${FONT_PACKAGE}/LICENSE`,
  "hedgehog-boat.svg": "site/pictures/hedgehog-boat.svg",
  "hedgehog-young.svg": "site/pictures/hedgehog-young.svg",
  "hedgehog-grown.svg": "site/pictures/hedgehog-grown.svg",
  "hedgehog-old.svg": "site/pictures/hedgehog-old.svg",
  "sea.svg": "site/pictures/sea.svg",
  "share.png": "site/pictures/share.png",
};
