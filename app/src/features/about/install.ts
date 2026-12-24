// What a press on "Install" does: the browser asks where it can, and otherwise the sheet with the two steps opens.
import { askToInstall, type InstallWay, openScreen } from "../../shell/layers/index.ts";

/** Brings the app to the home screen, as far as this browser lets it. */
export function install(way: InstallWay): void {
  if (way === "offered") void askToInstall();
  else openScreen("sheet.install");
}
