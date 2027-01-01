// A composition root for tests, never shipped. It starts the whole app with every module awake and Pro on, so the tests
// also reach what sleeps in the app that ships. The address asks for something else: `?off=<module id>` turns one
// module off and can stand there twice for two engines, `?blocked` makes the storage refuse everything, `#<screen>` opens a screen.
import { SHARED_FILES } from "../../../../app/src/shared-files.ts";
import "../../../../app/src/app.css";
import { tierOf } from "@app/core/entitlements";
import { createWebFiles } from "@app/platform/files/web";
import { createWebIdentity } from "@app/platform/identity/web";
import { createWebMedia } from "@app/platform/media/web";
import { createWebNet } from "@app/platform/net/web";
import { createNoReminder } from "@app/platform/reminder/web";
import { GOOGLE_APP } from "../../../../app/src/server.ts";
import type { StorageBody } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { createWebWindow } from "@app/platform/window/web";
import { createWebKeys } from "@app/platform/keys/web";
import { MODULES } from "../../../../app/src/modules.ts";
import type { SwitchStates } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";
import { startApp } from "../../../../app/src/start-app.ts";
import { createMadeUpVoice } from "../../support/made-up-voice.ts";
import { passTapHint } from "../../support/pass-first-run.ts";

/** Turns modules off, each by the first switch that its manifest names. Several have to have the same one. */
function switchOff(ids: readonly string[]): Partial<SwitchStates> {
  const [first, ...others] = ids;
  if (first === undefined) return {};
  const { dormant } = switchOneOff(first);
  if (others.length === 0) return switchOneOff(first);
  return { dormant: new Set([...(dormant ?? []), ...(switchOff(others).dormant ?? [])]) };
}

function switchOneOff(id: string): Partial<SwitchStates> {
  const module = MODULES.find((one) => one.id === id);
  if (module === undefined) throw new Error(`MODULES has no ${id}. Correct ?off= in the address.`);
  if (module.switchedOff === "never") throw new Error(`${id} can never be off, says its manifest.`);
  const { by } = module.switchedOff;
  if (by.includes("release")) return { dormant: new Set([module.id]) };
  if (by.includes("personal")) return { personalOff: new Set([module.id]) };
  if (tierOf(module.id) === "pro") return { hasPro: false };
  throw new Error(`${id} goes off only by the build switch: the removal test covers it.`);
}

/** A storage that a browser refuses, as in some private windows. */
function createBlockedStorage(): StorageBody {
  const refuse = () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const);
  return {
    read: refuse,
    list: refuse,
    change: refuse,
    remove: refuse,
    add: refuse,
    turnInto: refuse,
    claim: refuse,
    erase: refuse,
    copyOut: refuse,
    bringIn: refuse,
  };
}

const asked = new URLSearchParams(location.search);
const off = asked.getAll("off");
const storage = createMemoryStorage();
const voice = createMadeUpVoice();
voice.controls.offerMore();
await passTapHint(storage); // for every test but its own, which has the page `reader`
await showApp(
  await startApp(
    {
      files: createWebFiles(SHARED_FILES),
      identity: createWebIdentity(GOOGLE_APP),
      media: createWebMedia(),
      net: createWebNet(),
      reminder: createNoReminder(),
      voice: voice.port,
      storedFiles: createMemoryFiles(),
      storage: asked.has("blocked") ? createBlockedStorage() : storage,
      keys: createWebKeys(),
      window: createWebWindow(),
    },
    { dormant: new Set(), hasPro: true, ...switchOff(off) },
  ),
);
