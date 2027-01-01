// What all composition roots share. A root only chooses the bodies, so this file imports none.
import type { BoundBody, Failure } from "@app/core/contracts";
import { type FilesPort, filesPort } from "@app/platform/files";
import { type IdentityPort, identityPort } from "@app/platform/identity";
import { type KeysPort, keysPort } from "@app/platform/keys";
import { type MediaPort, mediaPort } from "@app/platform/media";
import { type NetPort, netPort } from "@app/platform/net";
import {
  carrierPort,
  eraserPort,
  type StoredFilesPort,
  storedFilesPort,
  saveChoice,
  type StorageBody,
  type StoragePort,
  storagePort,
} from "@app/platform/storage";
import { type ReminderPort, reminderPort } from "@app/platform/reminder";
import { type VoicePort, voicePort } from "@app/platform/voice";
import { type WindowPort, windowPort } from "@app/platform/window";
import { DORMANT } from "./dormant.ts";
import { MODULES } from "./modules.ts";
import {
  PERSONAL_SWITCH,
  type Registry,
  startRegistry,
  type SwitchStates,
} from "./shell/registry/index.ts";

/** The body of every port. A root that leaves one out does not compile. */
export interface AppBodies {
  readonly files: FilesPort;
  readonly identity: IdentityPort;
  readonly keys: KeysPort;
  readonly media: MediaPort;
  readonly net: NetPort;
  readonly reminder: ReminderPort;
  readonly storedFiles: StoredFilesPort;
  /** Bound to all three ports of the storage: two bodies could work on two devices, and a deletion would then delete nothing. */
  readonly storage: StorageBody;
  readonly voice: VoicePort;
  readonly window: WindowPort;
}

/** A started app. */
export interface StartedApp {
  readonly registry: Registry;
  /** What could not be read. The first screen tells the reader. */
  readonly failures: readonly Failure[];
}

/**
 * Binds the bodies to their ports, reads the personal switches and starts the registry with `MODULES`.
 *
 * A personal switch that cannot be read counts as on and joins `failures`: it never stops anyone from reading a book.
 *
 * @param switches - Only for test pages: switches that stand otherwise than in the app.
 * @throws An error, as a rejection, when the module list is wrong. That is a bug, and its message names the repair.
 */
export async function startApp(
  bodies: AppBodies,
  switches: Partial<SwitchStates> = {},
): Promise<StartedApp> {
  // A record and not a list: the compiler then asks for a line here as soon as `AppBodies` gains a port.
  const boundBodies: Readonly<Record<keyof AppBodies | "carrier" | "eraser", BoundBody>> = {
    files: filesPort.bind(bodies.files),
    identity: identityPort.bind(bodies.identity),
    keys: keysPort.bind(bodies.keys),
    media: mediaPort.bind(bodies.media),
    net: netPort.bind(bodies.net),
    reminder: reminderPort.bind(bodies.reminder),
    storedFiles: storedFilesPort.bind(bodies.storedFiles),
    storage: storagePort.bind(bodies.storage),
    eraser: eraserPort.bind(bodies.storage),
    carrier: carrierPort.bind(bodies.storage),
    voice: voicePort.bind(bodies.voice),
    window: windowPort.bind(bodies.window),
  };
  const { personalOff, failures } = await readPersonalSwitches(bodies.storage);
  const registry = startRegistry({
    modules: MODULES,
    bodies: Object.values(boundBodies),
    dormant: DORMANT,
    // Nothing can be bought before wave 6.
    hasPro: false,
    personalOff,
    ...switches,
    savePersonal: (id, isOn) =>
      saveChoice(bodies.storage, { kind: PERSONAL_SWITCH, id, fields: () => ({ isOn }) }),
  });
  return { registry, failures };
}

/** Finds the modules that the reader has turned off, and what could not be read on the way. */
async function readPersonalSwitches(
  storage: StoragePort,
): Promise<{ readonly personalOff: ReadonlySet<string>; readonly failures: readonly Failure[] }> {
  const switches = await storage.list(PERSONAL_SWITCH);
  if (!switches.ok) return { personalOff: new Set(), failures: [switches.error] };
  const { records, unread } = switches.value;
  return {
    personalOff: new Set(records.filter(({ isOn }) => !isOn).map(({ id }) => id)),
    failures: unread.map(({ error }) => error),
  };
}
