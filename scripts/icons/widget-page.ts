// The page from which the picture of the widget is taken before the app has drawn one of its own: the young hedgehog in its boat, with its
// beanie. The same measures as in app/src/features/companion/portrait/draw-portrait.ts, which draws all later ones.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Where the picture lies, and how large it is. */
export const WIDGET_PICTURE = {
  file: "android/app/src/main/res/drawable-nodpi/widget_hedgehog.png",
  width: 434,
  height: 460,
} as const;

const PICTURES = "app/src/features/companion/pictures";

/** Writes the page. `root` is the folder of the repository. */
export function writeWidgetPage(root: string): string {
  const read = (name: string): string => readFileSync(join(root, PICTURES, name), "utf8");
  const address = (name: string): string =>
    `data:image/svg+xml;base64,${Buffer.from(read(name)).toString("base64")}`;
  return `<body style="margin:0"><svg width="434" height="460" viewBox="0 -60 434 460">
<image href="${address("boat.svg")}" y="18" width="434" height="382"/>
<g transform="translate(78.12 3) scale(${String(303.8 / 304)})">
<image href="${address("hedgehog-young.svg")}" width="304" height="376"/>
<g transform="translate(-88 -142) translate(64 171.36) scale(.88)">${read("beanie.svg")}</g>
</g></svg>`;
}
