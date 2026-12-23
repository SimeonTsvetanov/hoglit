import { defineModule } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { rowOf } from "./manifest-row.ts";
import { lending } from "./test/made-up-modules.ts";

describe("rowOf", () => {
  it("shows a feature as its manifest describes it", () => {
    expect(rowOf(lending)).toEqual({
      id: "feature.lending",
      layer: "feature",
      name: "lending",
      what: "Lends a book to a friend",
      wave: 3,
      needs: ["platform.storage", "core.library"],
      emits: ["book.removed"],
      hears: ["book.finished", "book.added"],
      tier: "free",
      off: "No Lend button",
      slot: "shelf.menu, settings",
    });
  });

  it("shows a feature that adds nothing to Settings and is never switched off", () => {
    const { slots, words, publicWords } = lending;
    const plain = defineModule({
      id: "feature.help",
      wave: 1,
      what: "Helps",
      needs: [],
      switchedOff: "never",
      emits: [],
      hears: {},
      slots,
      words,
      publicWords,
    });

    expect(rowOf(plain)).toMatchObject({ off: "—", slot: "shelf.menu" });
  });
});
