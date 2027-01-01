// The whole shell with two made-up features in the place of the real ones. `?failures=CODE,CODE` tells it what could not
// be read at the start, and `?left=NAME` that the last app ended while this file was on its way to the shelf. The events
// "new-version" and "no-new-version", sent to the window, play that a new version of the app has arrived and that it is gone.
import "../../../../app/src/app.css";
import { ERROR_CODES, type PlainErrorCode, VALUES_IN_WORDS } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { identityPort } from "@app/platform/identity";
import { createWebIdentity } from "@app/platform/identity/web";
import { netPort } from "@app/platform/net";
import { createWebNet } from "@app/platform/net/web";
import { reminderPort } from "@app/platform/reminder";
import { createNoReminder } from "@app/platform/reminder/web";
import { GOOGLE_APP } from "../../../../app/src/server.ts";
import { voicePort } from "@app/platform/voice";
import { createWebVoice } from "@app/platform/voice/web";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { createWebKeys } from "@app/platform/keys/web";
import { keysPort } from "@app/platform/keys";
import { MODULES } from "../../../../app/src/modules.ts";
import { ARRIVAL } from "../../../../app/src/shell/import/index.ts";
import {
  madeUpExtra,
  madeUpFeature,
} from "../../../../app/src/shell/layers/test/made-up-features.tsx";
import type { NewVersion } from "../../../../app/src/shell/layers/index.ts";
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
    identityPort.bind(createWebIdentity(GOOGLE_APP)),
    netPort.bind(createWebNet()),
    reminderPort.bind(createNoReminder()),
    voicePort.bind(createWebVoice()),
    keysPort.bind(createWebKeys()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(),
  hasPro: true,
  personalOff: new Set(),
  savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
});

let waiting: object | undefined;
addEventListener("new-version", () => (waiting = {}));
addEventListener("no-new-version", () => (waiting = undefined));
const newVersion: NewVersion = {
  waiting: () => waiting,
  subscribe: (onChange) => {
    const events = ["new-version", "no-new-version"];
    for (const event of events) addEventListener(event, onChange);
    return () => {
      for (const event of events) removeEventListener(event, onChange);
    };
  },
  use: () => {
    document.title = "The new version is used";
  },
};

await showApp({ registry, failures: codes.filter(isCode).map((code) => ({ code })) }, newVersion);
