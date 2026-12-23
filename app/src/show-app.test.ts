// What the first drawing is given, without a browser: the drawing itself is replaced, and all that leads to it is real.
import { type Failure, INTERNAL_ID } from "@app/core/contracts";
import { createMemoryStorage } from "@app/platform/storage/memory";
import type { WindowShape } from "@app/platform/window";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showApp } from "./show-app.tsx";
import { Layers } from "./shell/layers/index.ts";
import { startApp } from "./start-app.ts";

// A page draws into an element; here a text is enough for the components to run.
vi.mock("react-dom/client", () => ({ createRoot: () => ({ render: renderToString }) }));
vi.mock(import("./shell/layers/index.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  Layers: vi.fn((): ReactNode => null),
  openFirstScreen: () => Promise.resolve(),
}));

const SHAPE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };

beforeEach(() => {
  vi.stubGlobal("navigator", { languages: ["en"] });
  vi.stubGlobal("document", { documentElement: {}, getElementById: () => ({}) });
});

/** Opens the app on a device that holds these cells, and returns the failures that the first screen is told. */
async function openWith(
  cells: ReadonlyMap<string, string>,
): Promise<readonly Failure[] | undefined> {
  const storage = createMemoryStorage({ cells: new Map(cells) });
  await showApp(
    await startApp({
      storage,
      window: { current: () => SHAPE, subscribe: () => () => undefined },
    }),
  );
  return vi.mocked(Layers).mock.lastCall?.[0].failures;
}

describe("showApp", () => {
  const language = [`${INTERNAL_ID}:language:app`, "{"] as const;
  const personalSwitch = [`${INTERNAL_ID}:personalSwitch:feature.stats`, "{"] as const;

  it.each([
    ["nothing", [], 0],
    ["the language", [language], 1],
    ["a switch", [personalSwitch], 1],
    ["both", [language, personalSwitch], 2],
  ])("tells the reader when %s could not be read", async (_, cells, count) => {
    const failures = await openWith(new Map(cells));
    expect(failures?.map(({ code }) => code)).toEqual(Array(count).fill("RECORD_DAMAGED"));
  });
});
