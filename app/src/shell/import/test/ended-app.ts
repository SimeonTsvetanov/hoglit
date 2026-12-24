// An app that ends in the middle of an import, and the start after it. "Ended" is played by calls that are never answered;
// tests/e2e/pages/import ends a real browser. For tests only.
import type { Failure } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { expect, vi } from "vitest";
import { finishLeftImports, importBooks } from "../index.ts";
import {
  type Device,
  endAfter,
  endAppsOn,
  type MadeUpApp,
  startOn,
  type Watch,
} from "./made-up-app.ts";
import { createQuietDevice, SEA } from "./the-sea.ts";

/**
 * Begins an import of these files, ends the app after so many calls, and returns the device as the next start finds it. The
 * calls: an arrival for each file; then for each its bytes, its arrival with the fingerprint, the cover if it has one, the
 * edition, the book, the file, its arrival away.
 */
export async function endDuring(
  passing: number,
  {
    on = createQuietDevice(),
    files = [SEA],
  }: { readonly on?: Device; readonly files?: readonly GivenFile[] } = {},
): Promise<Device> {
  const { context, calls } = startOn(on, endAfter(passing));
  void importBooks(context, files);
  await vi.waitFor(() => {
    expect(calls.filter((call) => !call.startsWith("send"))).toHaveLength(passing + 1);
  });
  return endAppsOn(on);
}

/** An app that has cleared up what the last one left. */
export interface StartedAgain extends MadeUpApp {
  /** What the reader was told of it. */
  readonly told: readonly Failure[];
}

/** Starts the app and lets it clear up. `prepare` is the last to touch the app before that. */
export async function startAgain(
  device: Device,
  {
    watch,
    prepare,
  }: {
    readonly watch?: Watch;
    readonly prepare?: (app: MadeUpApp) => unknown;
  } = {},
): Promise<StartedAgain> {
  const app = startOn(device, watch);
  await prepare?.(app);
  const told: Failure[] = [];
  await finishLeftImports(app.context, (failure) => told.push(failure));
  return { ...app, told };
}

/** What the reader is told when these files did not arrive. */
export function notArrived(...names: readonly string[]): Failure {
  return { code: "BOOKS_NOT_ARRIVED", values: { names } };
}
