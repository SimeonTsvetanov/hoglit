// `pnpm icons:write` draws the PNG files of the app's icon from app/public/icon.svg. Run it after a change to that file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import playwright from "../../playwright.config.ts";
import { type Icon, ICONS } from "./icons.ts";

const PUBLIC = join(fileURLToPath(new URL("../..", import.meta.url)), "app/public");

/** Writes the page that shows the icon and nothing else. */
function writePage({ size, corners }: Icon, svg: string): string {
  const address = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const radius = corners === "round" ? "22%" : "0";
  return `<body style="margin:0"><img src="${address}" style="display:block;width:${String(size)}px;border-radius:${radius}">`;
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
await browser.close();
process.stdout.write(`icons: wrote ${ICONS.map(({ file }) => file).join(", ")}\n`);
