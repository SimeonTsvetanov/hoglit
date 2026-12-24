// `pnpm icons:write` draws the PNG files of the app's icon from app/public/icon.svg, also the one of the Android app. Run it
// after a change to that file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import playwright from "../../playwright.config.ts";
import { ANDROID_LAYER, type Icon, ICONS } from "./icons.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PUBLIC = join(ROOT, "app/public");

/** Writes the page that shows the icon and nothing else. */
function writePage({ size, corners }: Pick<Icon, "size" | "corners">, svg: string): string {
  const address = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const radius = corners === "round" ? "22%" : "0";
  const style = `display:block;width:${String(size)}px;border-radius:${radius};margin:auto`;
  return `<body style="margin:0;height:100vh;display:grid"><img src="${address}" style="${style}">`;
}

const svg = readFileSync(join(PUBLIC, "icon.svg"), "utf8");
// The browser of the tests: no package that draws pictures is needed for four files.
const browser = await chromium.launch(playwright.use?.launchOptions);
for (const icon of ICONS) {
  const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
  await page.setContent(writePage(icon, svg));
  const picture = await page.screenshot({ omitBackground: icon.corners === "round" });
  writeFileSync(join(PUBLIC, "icons", icon.file), picture);
}
const { size, drawnSize } = ANDROID_LAYER;
const page = await browser.newPage({ viewport: { width: size, height: size } });
await page.setContent(writePage({ size: drawnSize, corners: "full" }, svg));
writeFileSync(join(ROOT, ANDROID_LAYER.file), await page.screenshot({ omitBackground: true }));
await browser.close();
process.stdout.write(
  `icons: wrote ${[...ICONS, ANDROID_LAYER].map(({ file }) => file).join(", ")}\n`,
);
