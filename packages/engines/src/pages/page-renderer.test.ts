// What of the renderer can be seen without a browser. The rest is tried in tests/e2e/pages/book-pages.
import type { PagesOptions } from "@app/core/contracts";
import { enginePages, pageRenderer } from "@app/engines/pages";
import { expect, it, vi } from "vitest";

// The engine behind the door cannot be fetched, as after an update of the app while there is no connection.
vi.mock("./open-chapter.ts", () => {
  throw new Error("Failed to fetch dynamically imported module.");
});

// That this file runs in Node at all shows it too: nothing behind the door asks for a browser before a book is opened.
it("has a light door: the engine is loaded by the first book, and a failure of that has a code", async () => {
  expect(enginePages.id).toBe("engine.pages");
  const nobodyLooks: unknown = undefined;
  // because the engine, which would read the options, never comes
  const opened = await pageRenderer.open(nobodyLooks as PagesOptions<HTMLElement>);
  expect(opened).toMatchObject({ ok: false, error: { code: "ENGINE_NOT_LOADED" } });
});
