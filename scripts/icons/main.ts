// `pnpm icons:write` draws the PNG files of the app's icon from app/public/icon.svg, also the one of the Android app, what that shows
// while it starts, and the first picture of its widget. Run it after a change to that file or to the rolled-up hedgehog.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import playwright from "../../playwright.config.ts";
import { ANDROID_LAYER, type Icon, ICONS } from "./icons.ts";
import { readGradients, readShapes } from "./browser/read-shapes.ts";
import { WIDGET_PICTURE, writeWidgetPage } from "./widget-page.ts";
import { START_FILE, writeStart } from "./write-start.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PUBLIC = join(ROOT, "app/public");

/** The hedgehog with which the app begins. */
const CURLED = "app/src/features/companion/pictures/hedgehog-curled.svg";

/** The width of the sheet of the drawing. */
const SHEET = 512;

/** What says how a picture is drawn. */
type Drawn = Pick<Icon, "size" | "corners" | "margin">;

/** Shows more of the ground around the sheet, or nothing but the sheet. */
function widen(svg: string, margin: number): string {
  const wide = String(SHEET + 2 * margin);
  return svg.replace(
    `viewBox="0 0 ${String(SHEET)} ${String(SHEET)}"`,
    `viewBox="${String(-margin)} ${String(-margin)} ${wide} ${wide}"`,
  );
}

/** Writes the page that shows the icon and nothing else. */
function writePage({ size, corners, margin }: Drawn, svg: string): string {
  const address = `data:image/svg+xml;base64,${Buffer.from(widen(svg, margin)).toString("base64")}`;
  const radius = corners === "round" ? "22%" : "0";
  const style = `display:block;width:${String(size)}px;border-radius:${radius}`;
  return `<body style="margin:0"><img src="${address}" style="${style}">`;
}

const svg = readFileSync(join(PUBLIC, "icon.svg"), "utf8");
// The browser of the tests: no package that draws pictures is needed for a few files.
const browser = await chromium.launch(playwright.use?.launchOptions);

/** Draws one picture into this file. */
async function draw(path: string, icon: Drawn): Promise<void> {
  const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
  await page.setContent(writePage(icon, svg));
  writeFileSync(path, await page.screenshot({ omitBackground: icon.corners === "round" }));
}

for (const icon of ICONS) await draw(join(PUBLIC, "icons", icon.file), icon);
await draw(join(ROOT, ANDROID_LAYER.file), ANDROID_LAYER);

/** Reads the rolled-up hedgehog in the browser, and writes it as a drawing of Android. */
async function writeStartOfAndroid(): Promise<void> {
  const page = await browser.newPage();
  await page.setContent(readFileSync(join(ROOT, CURLED), "utf8"));
  const path = join(ROOT, START_FILE);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    writeStart(await page.evaluate(readShapes), await page.evaluate(readGradients)),
  );
}

/** Draws what the widget shows before the app was open. */
async function drawWidget(): Promise<void> {
  const { file, width, height } = WIDGET_PICTURE;
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(writeWidgetPage(ROOT));
  const path = join(ROOT, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await page.screenshot({ omitBackground: true }));
}

await writeStartOfAndroid();
await drawWidget();
await browser.close();
process.stdout.write(
  `icons: wrote ${[...ICONS, ANDROID_LAYER, { file: START_FILE }, WIDGET_PICTURE].map(({ file }) => file).join(", ")}\n`,
);
