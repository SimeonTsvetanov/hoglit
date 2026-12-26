// What Settings says about a deletion that is slow, that fails, or that nobody waits for any more. What is deleted is tested
// in app/src/shell/recorder and app/test/deleted-history.test.ts.
import type { ModuleContext, Result } from "@app/core/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteHistory } from "../../shell/recorder/index.ts";
import { type Deletion, forgetOutcome, startDeletion, useDeletion } from "./deletion.ts";

vi.mock("../../shell/recorder/index.ts", () => ({ deleteHistory: vi.fn() }));

const send = vi.fn();

const settings = vi.hoisted(() => ({ redraw: () => undefined, close: (): void => undefined }));

// Without a page there is nothing to draw again, so this says only that the section is there.
vi.mock(import("react"), async (importOriginal) => ({
  ...(await importOriginal()),
  useSyncExternalStore: (subscribe, read) => {
    settings.close = subscribe(settings.redraw);
    return read();
  },
}));

const DELETED: Result<void> = { ok: true, value: undefined };
const BLOCKED: Result<void> = { ok: false, error: { code: "STORAGE_BLOCKED" } };
// because only two things are asked of it: the context of the recorder, which the replaced deletion does not look at, and to send
const CONTEXT = { contextOf: () => undefined, send } as unknown as ModuleContext;

/** Draws the section in Settings, and returns what it has to say. */
function Settings(): Deletion {
  return useDeletion();
}

/** Closes Settings, as `HistoryDeletion` does it. */
function closeSettings(): void {
  settings.close();
  forgetOutcome();
}

/** Starts a deletion that waits for its end. */
function startSlowly() {
  const answer = Promise.withResolvers<Result<void>>();
  vi.mocked(deleteHistory).mockReturnValueOnce(answer.promise);
  return { ...answer, ended: startDeletion(CONTEXT) };
}

beforeEach(() => {
  vi.mocked(deleteHistory).mockReset();
  send.mockReset();
  closeSettings();
});

describe("a deletion while Settings is open", () => {
  it("is shown while it runs and when it is done, and is forgotten when Settings is closed", async () => {
    expect(Settings()).toEqual({ step: "none" });
    const { resolve, ended } = startSlowly();
    expect(Settings()).toEqual({ step: "running" });
    resolve(DELETED);
    await ended;
    expect(Settings()).toEqual({ step: "done" });
    closeSettings();
    expect(Settings()).toEqual({ step: "none" });
  });

  it("runs once, however often it is started", async () => {
    Settings();
    const { resolve, ended } = startSlowly();
    await startDeletion(CONTEXT);
    expect(deleteHistory).toHaveBeenCalledOnce();
    expect(Settings()).toEqual({ step: "running" });
    resolve(DELETED);
    await ended;
  });

  it("says that nothing was deleted when a mistake of ours stops it, and can be tried again", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
    Settings();
    const bug = new Error("a bug");
    const { reject, ended } = startSlowly();
    reject(bug);
    await ended;
    const failure = { code: "HISTORY_NOT_DELETED", cause: bug };
    expect(Settings()).toEqual({ step: "failed", failure });
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.any(String), bug);
    vi.mocked(deleteHistory).mockResolvedValueOnce(DELETED);
    await startDeletion(CONTEXT);
    expect(Settings()).toEqual({ step: "done" });
  });
});

describe("a deletion that is still running when Settings is closed", () => {
  it.each([
    ["is not told later when it went well", DELETED, { step: "none" }],
    ["is told later when it failed", BLOCKED, { step: "failed", failure: BLOCKED.error }],
  ])("%s", async (_, answer, later) => {
    Settings();
    const { resolve, ended } = startSlowly();
    closeSettings();
    resolve(answer);
    await ended;
    expect(Settings()).toEqual(later);
    expect(send).toHaveBeenCalledTimes(answer.ok ? 1 : 0);
  });

  it("is still shown to who comes back before its end", async () => {
    Settings();
    const { resolve, ended } = startSlowly();
    closeSettings();
    expect(Settings()).toEqual({ step: "running" });
    resolve(DELETED);
    await ended;
    expect(Settings()).toEqual({ step: "done" });
  });
});
