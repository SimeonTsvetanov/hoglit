// One window of the app over a device in memory, with nothing in it but the recorder and a made-up module, which sends every
// recorded event and hears that a session has ended. For tests only.
import {
  defineModule,
  type EventPayload,
  type Failure,
  type Locator,
  type ModuleContext,
  type Outline,
  type SendEvent,
  type Stored,
  type Session,
} from "@app/core/contracts";
import { type Moment, OPEN_SESSION, RECORDED_EVENTS, SESSION } from "@app/core/sessions";
import { filesPort, platformFiles } from "@app/platform/files";
import {
  eraserPort,
  platformStorage,
  type StoragePort,
  storagePort,
  storedFilesPort,
} from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { vi } from "vitest";
import { shellEvents } from "../../events/index.ts";
import { shellImport } from "../../import/index.ts";
import { shellRegistry, startRegistry } from "../../registry/index.ts";
import { type OpenBook, openBook, shellRecorder, startRecorder } from "../index.ts";

/** What a device keeps: full key → JSON text. A copy of it is the device after the app was killed. */
export type Cells = Map<string, string>;

/** One second, in the unit of every clock and timer. */
export const SECOND = 1_000;
/** One minute. */
export const MINUTE = 60 * SECOND;

/** 2026-12-23, 20:00 in Sofia. */
export const EVENING = Date.UTC(2026, 11, 23, 18);
/** The end of that day in Sofia. */
export const MIDNIGHT = EVENING + 240 * MINUTE;

/** Lets time pass on the clock of the test, and waits for everything that happens in it. */
export async function pass(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

/** Looks at the clock of the test, on a device in Sofia in winter. */
export function sofiaTime(): Moment {
  return { at: Date.now(), timeZone: "Europe/Sofia", utcOffsetMinutes: 120 };
}

/** Where every book of these tests is opened. */
export const BEGINNING: Locator = placeAt(0);

/** Returns a place in the only chapter of the book. */
export function placeAt(charactersBefore: number): Locator {
  return {
    chapter: 0,
    charactersBefore,
    countingRule: 1,
    around: { before: "", after: "" },
    progress: charactersBefore / 10_000,
  };
}

/** The only book of these tests. */
export const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [{ characters: 10_000, words: 2_000 }],
  contents: [],
};

/** Opens it at its beginning, as a reading screen does. */
export function openTheBook(context: ModuleContext): OpenBook {
  return openBook(context, { editionId: "e1", from: BEGINNING });
}

/** Returns how long was read in each session. */
export function secondsOf(sessions: readonly Session[]): readonly number[] {
  return sessions.map(({ activeSeconds }) => activeSeconds);
}

/** A window that has started. */
export interface ReaderWindow {
  /** The context of the recorder, as a reading screen gets it. */
  readonly context: ModuleContext;
  /** Sends one of the recorded events, as another module does. */
  readonly send: SendEvent;
  /** Every `session.ended` that was sent in this window. */
  readonly heard: readonly EventPayload<"session.ended">[];
  /** What the reader was told. */
  readonly told: readonly Failure[];
  /** Resolves when the sessions of the last start are closed. */
  readonly started: Promise<void>;
}

/** Opens a window over a device. `spoil` makes its storage refuse something; the deletion of the history is never spoiled. */
export function openWindow(
  cells: Cells,
  spoil: (sound: StoragePort) => StoragePort = (sound) => sound,
): ReaderWindow {
  const heard: EventPayload<"session.ended">[] = [];
  const told: Failure[] = [];
  const listener = (payload: EventPayload<"session.ended">): void => {
    heard.push(payload);
  };
  const other = defineModule({
    id: "shell.look",
    wave: 1,
    what: "Made up for a test",
    needs: [],
    switchedOff: "never",
    emits: RECORDED_EVENTS,
    hears: { "session.ended": () => Promise.resolve(listener) },
  });
  const sound = createMemoryStorage({ cells });
  const registry = startRegistry({
    modules: [
      platformFiles,
      platformStorage,
      shellEvents,
      shellRegistry,
      shellImport, // only for its claim of the shelf
      shellRecorder,
      other,
    ],
    bodies: [
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: () => Promise.resolve({ ok: true, value: true }),
      }),
      storagePort.bind(spoil(sound)),
      eraserPort.bind(sound),
      storedFilesPort.bind(createMemoryFiles()),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests.")),
  });
  const context = registry.contextOf("shell.recorder");
  const started = startRecorder(context, {
    appVersion: "0.1.0",
    now: sofiaTime,
    tellReader: (failure) => {
      told.push(failure);
    },
  });
  const { send } = registry.contextOf(other.id);
  return { context, send, heard, told, started };
}

/** What lies on a device about the reading, the oldest first. */
export interface KeptSessions {
  readonly closed: readonly Stored<Session>[];
  readonly open: readonly Stored<Session>[];
}

/** Reads all sessions of a device. */
export async function readSessions(cells: Cells): Promise<KeptSessions> {
  const storage = createMemoryStorage({ cells });
  const [closed, open] = [await storage.list(SESSION), await storage.list(OPEN_SESSION)];
  if (!closed.ok || !open.ok) throw new Error("A memory storage reads what lies in its cells.");
  const byStart = (a: Session, b: Session): number => a.startedAt - b.startedAt;
  return {
    closed: closed.value.records.toSorted(byStart),
    open: open.value.records.toSorted(byStart),
  };
}
