// A composition root for tests, never shipped: the app as it ships, over a storage that a spec prepares. What it keeps
// outlives a reload, so a spec can start the app again, or lay a record in it before the first start.
// The address asks for more: `?storage=<name in STORAGES>` gives the storage a fault, `?without=<module id>` builds the
// app without that module, `?awake=<module id>` wakes one that sleeps in the app as it ships. Both can stand there more than once.
// `?reminds` gives it a phone that can remind, which `window.phone` shows.
// `?start` begins with the rolled-up hedgehog, as app/index.html does; without it a spec has the app before it at once.
import "../../../../app/src/app.css";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { mediaPort } from "@app/platform/media";
import { createWebMedia } from "@app/platform/media/web";
import { identityPort } from "@app/platform/identity";
import { createWebIdentity } from "@app/platform/identity/web";
import { netPort } from "@app/platform/net";
import { createWebNet } from "@app/platform/net/web";
import { reminderPort } from "@app/platform/reminder";
import { createMadeUpPhone, type MadeUpPhone } from "@app/platform/reminder/made-up";
import curled from "../../../../app/src/features/companion/pictures/hedgehog-curled.svg";
import { GOOGLE_APP } from "../../../../app/src/server.ts";
import { voicePort } from "@app/platform/voice";
import { createWebVoice } from "@app/platform/voice/web";
import {
  carrierPort,
  eraserPort,
  type StorageBody,
  storagePort,
  storedFilesPort,
} from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { createWebKeys } from "@app/platform/keys/web";
import { keysPort } from "@app/platform/keys";
import { followReminders } from "../../../../app/src/android-reminder.ts";
import { DORMANT } from "../../../../app/src/dormant.ts";
import { MODULES } from "../../../../app/src/modules.ts";
import { followInstall } from "../../../../app/src/shell/layers/index.ts";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";

declare global {
  interface Window {
    /** Keeps a record while the app runs, as another window of it would. */
    keepRecord: (key: string, text: string) => void;
    /** The phone that reminds, with `?reminds`. */
    phone: MadeUpPhone;
  }
}

/** The cells of the memory storage, written through to the storage of the tab, which a reload does not empty. */
class LastingCells extends Map<string, string> {
  override set(key: string, text: string): this {
    sessionStorage.setItem(key, text);
    return super.set(key, text);
  }
  override delete(key: string): boolean {
    sessionStorage.removeItem(key);
    return super.delete(key);
  }
}

const REFUSED = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
const refuse = () => Promise.resolve(REFUSED);

/** Refuses the first write, but only once the second has begun, as a slow disk does. The second is kept. */
function refuseFirstWriteLate(storage: StorageBody): StorageBody {
  const second = Promise.withResolvers<undefined>();
  let writes = 0;
  return {
    ...storage,
    change: async (...asked) => {
      writes += 1;
      if (writes === 1) {
        await second.promise;
        return REFUSED;
      }
      second.resolve(undefined);
      return storage.change(...asked);
    },
  };
}

/** The storages a spec can ask for by name. */
const STORAGES = new Map<string, (sound: StorageBody) => StorageBody>([
  ["sound", (sound) => sound],
  ["unreadable", (sound) => ({ ...sound, read: refuse })],
  ["unwritable", (sound) => ({ ...sound, change: refuse, erase: refuse, bringIn: refuse })],
  ["stuck", (sound) => ({ ...sound, change: () => new Promise(() => undefined) })],
  ["late-refusal", refuseFirstWriteLate],
]);

const asked = new URLSearchParams(location.search);

// An unknown name stops the page: a spec with a slip in its address would otherwise test the healthy app.
const storageName = asked.get("storage") ?? "sound";
const spoil = STORAGES.get(storageName);
if (spoil === undefined) {
  throw new Error(`No storage is called "${storageName}": write a name from STORAGES in the spec.`);
}
const without = new Set(asked.getAll("without"));
const awake = new Set(asked.getAll("awake"));
const unknown = [...without, ...awake].filter((name) => !MODULES.some(({ id }) => id === name));
if (unknown.length > 0) {
  throw new Error(
    `No module is called "${unknown.join(", ")}": write an id from MODULES after ?without= or ?awake=.`,
  );
}

if (asked.has("start")) {
  const [scene, ball] = [document.createElement("div"), new Image()];
  scene.id = "start";
  scene.className = "start-scene";
  ball.className = "start-ball";
  ball.src = curled;
  scene.append(ball);
  document.body.append(scene);
}

const cells = new LastingCells(Object.entries(sessionStorage));
const storage = spoil(createMemoryStorage({ cells }));
window.keepRecord = (key, text) => {
  cells.set(key, text);
};
window.phone = createMadeUpPhone();
const registry = startRegistry({
  modules: MODULES.filter(({ id }) => !without.has(id)),
  bodies: [
    filesPort.bind(createWebFiles()),
    mediaPort.bind(createWebMedia()),
    identityPort.bind(createWebIdentity(GOOGLE_APP)),
    netPort.bind(createWebNet()),
    reminderPort.bind({ remind: asked.has("reminds") ? window.phone.body : undefined }),
    voicePort.bind(createWebVoice()),
    storagePort.bind(storage),
    eraserPort.bind(storage),
    carrierPort.bind(storage),
    storedFilesPort.bind(createMemoryFiles()),
    keysPort.bind(createWebKeys()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set([...DORMANT].filter((id) => !awake.has(id))),
  hasPro: false,
  personalOff: new Set(),
  savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
});
followInstall(() => false);
const words = await showApp({ registry, failures: [] });
if (asked.has("reminds")) await followReminders(registry, words);
