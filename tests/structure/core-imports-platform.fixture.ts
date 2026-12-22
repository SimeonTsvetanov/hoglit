// Broken on purpose: a pure rule reaches for the device. The longer name must not hide the package.
import { openStorage } from "@app/platform/storage";

export const broken = openStorage;
