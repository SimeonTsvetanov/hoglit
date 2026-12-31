// The composition roots, run as a page runs them: importing the file starts the app.
import { platformStorage } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import page from "../index.html?raw";
import settings from "../vite.config.ts?raw";
import { shellEvents } from "./shell/events/index.ts";
import { shellRegistry, startRegistry } from "./shell/registry/index.ts";

// The registry works as always; the tests only look at what it starts with.
vi.mock("./shell/registry/index.ts", { spy: true });
// Node has no window: the browser tests show the drawing.
vi.mock("./show-app.tsx", () => ({ showApp: () => Promise.resolve() }));
vi.mock("@app/platform/files/web", () => ({ createWebFiles: () => ({}) }));
vi.mock("@app/platform/keys/web", () => ({ createWebKeys: () => ({}) }));
vi.mock("@app/platform/window/full-screen", () => ({ keepFullScreen: () => undefined }));
vi.mock("@app/platform/window/web", () => ({ createWebWindow: () => ({}) }));

// What the web root listens to and asks of the browser: whether the app runs from its icon, and the offer to install it.
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("window", { addEventListener: () => undefined });
});

describe("a composition root starts the registry with the modules of the app", () => {
  // A list that does not fit together, or a missing body, throws here as it would in the page.
  it.each([
    ["main.web.ts", () => import("./main.web.ts")],
    ["main.android.ts", () => import("./main.android.ts")],
  ])("%s", async (_, runRoot) => {
    await runRoot();
    const modules: unknown = expect.arrayContaining([platformStorage, shellRegistry, shellEvents]);
    expect(startRegistry).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ modules }));
  });
});

describe("the page", () => {
  it("runs the root that the mode of the build names, and nothing else", () => {
    const scripts = [...page.matchAll(/<script\b[^>]*>/g)].map(([tag]) => tag);
    expect(scripts).toEqual(['<script type="module" src="/src/main.%MODE%.ts">']);
  });

  it("is that of the web app when a build names no mode", () => {
    expect(settings).toContain('  mode: "web",');
  });
});
