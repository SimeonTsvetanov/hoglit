// The whole shell with two made-up features in the place of the real ones. `?failures=CODE,CODE` tells it what could not
// be read at the start, and `?left=NAME` that the last app ended while this file was on its way to the shelf.
import "../../../../app/src/app.css";
import { ERROR_CODES, type PlainErrorCode, VALUES_IN_WORDS } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { MODULES } from "../../../../app/src/modules.ts";
import { ARRIVAL } from "../../../../app/src/shell/import/index.ts";
import {
  madeUpExtra,
  madeUpFeature,
} from "../../../../app/src/shell/layers/test/made-up-features.tsx";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";

const isCode = (text: string): text is PlainErrorCode =>
  Object.hasOwn(ERROR_CODES, text) && !Object.hasOwn(VALUES_IN_WORDS, text);
const search = new URLSearchParams(location.search);
const codes = search.get("failures")?.split(",") ?? [];

const storage = createMemoryStorage();
const left = search.get("left");
if (left !== null) {
  const arrival = { name: left, bytes: 1, number: 1, isRefused: false };
  await storage.change(ARRIVAL, "left", () => arrival);
}

const registry = startRegistry({
  // The one with a switch comes first: so its screen "main.twin" wins over the other's while it is on.
  modules: [...MODULES.filter(({ id }) => !id.startsWith("feature.")), madeUpExtra, madeUpFeature],
  bodies: [
    filesPort.bind(createWebFiles()),
    storagePort.bind(storage),
    storedFilesPort.bind(createMemoryFiles()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(),
  hasPro: true,
  personalOff: new Set(),
  savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
});
await showApp({ registry, failures: codes.filter(isCode).map((code) => ({ code })) });
