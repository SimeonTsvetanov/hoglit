// The PNG files that a phone asks for when it installs the app, made from app/public/icon.svg. The manifest and
// app/index.html name the same files, and icons.test.ts compares them. The folder is not kept for use without a
// connection (app/build/offline.ts): the app itself never shows them.

/** One PNG file, made from the SVG. */
export interface Icon {
  /** Its name in `app/public/icons`. */
  readonly file: string;
  /** Its width and height in pixels. */
  readonly size: number;
  /**
   * `"round"`: shown as it is, so it brings its own rounded corners. `"full"`: the phone cuts the shape out itself, and
   * paints black where such a picture lets something shine through.
   */
  readonly corners: "round" | "full";
  /** Which file names it: the web manifest, or the page (`app/index.html`), where an iPhone looks. */
  readonly namedIn: "manifest" | "page";
}

/**
 * Which drawing this is, by number: it stands behind the address of each icon in the manifest. Chrome looks for a new icon of an
 * installed app only when the address is a new one, so count on after every change to icon.svg that a reader shall see.
 */
export const DRAWING = 2;

/** Every PNG file, with the reason why it is there. */
export const ICONS: readonly Icon[] = [
  // Chrome offers to install an app only when its manifest has these two sizes.
  { file: "icon-192.png", size: 192, corners: "round", namedIn: "manifest" },
  { file: "icon-512.png", size: 512, corners: "round", namedIn: "manifest" },
  // Android cuts it to the shape of the other icons on the phone.
  { file: "icon-maskable-512.png", size: 512, corners: "full", namedIn: "manifest" },
  // The Home Screen of an iPhone takes this one and not those of the manifest.
  { file: "apple-touch-icon.png", size: 180, corners: "full", namedIn: "page" },
];

/**
 * The upper layer of the icon in the Android app. Android gives the two layers 108 parts and shows at least the middle 66 of
 * them, so the picture is drawn smaller than its file: what matters in it then fills those 66. Around it is nothing.
 */
export const ANDROID_LAYER = {
  file: "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png",
  size: 432, // 108 parts at the finest screen, which has 4 pixels for each
  drawnSize: 312,
} as const;
