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
  "site/styles/values.css",
  "site/styles/site.css",
  "site/styles/top.css",
  "site/styles/alive.css",
  "site/styles/voyage.css",
  "site/styles/voyage-motion.css",
  "site/styles/cabins.css",
  "site/styles/cabins-motion.css",
  "site/styles/stops.css",
  "site/styles/bands.css",
  "site/styles/numbers.css",
  "site/styles/get.css",
  "site/styles/ending.css",
  "site/styles/sub.css",
];

/** Folders copied with all that is in them. */
export const COPIED_FOLDERS: Readonly<Record<string, string>> = {
  cabins: "site/pictures/cabins",
  screens: "site/pictures/screens",
};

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
  "waves.svg": "site/pictures/waves.svg",
  "clouds.svg": "site/pictures/clouds.svg",
  "scan.svg": "site/pictures/scan.svg",
  "stars.svg": "site/pictures/stars.svg",
  "icon.svg": "app/public/icon.svg",
  "share-bg.png": "site/pictures/share-bg.png",
  "share-en.png": "site/pictures/share-en.png",
};
