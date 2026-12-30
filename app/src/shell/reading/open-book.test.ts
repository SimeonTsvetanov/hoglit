// The meeting place of the open book: who shows it, who reads it, and the way to a place.
import { describe, expect, it, vi } from "vitest";
import type { Locator } from "@app/core/contracts";
import { currentBook, leadInRecording, openAt, showOpenBook, takeWantedPlace } from "./index.ts";
import { openScreen } from "../layers/index.ts";
import { madeUpBook } from "./test/made-up-book.ts";

vi.mock(import("../layers/index.ts"), async (load) => ({ ...(await load()), openScreen: vi.fn() }));

const place: Locator = {
  chapter: 1,
  charactersBefore: 7,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

describe("the open book", () => {
  it("is there for whoever asks for it by its id, until it closes", () => {
    showOpenBook("walden", madeUpBook());
    expect(currentBook("walden")?.editionId).toBe("walden");
    expect(currentBook("dracula")).toBeUndefined();
    showOpenBook("walden", undefined);
    expect(currentBook("walden")).toBeUndefined();
  });

  it("is not closed by the screen of the book before", () => {
    showOpenBook("dracula", madeUpBook({ bookId: "dracula" }));
    showOpenBook("walden", undefined);
    expect(currentBook("dracula")).toBeDefined();
    showOpenBook("dracula", undefined);
  });
});

describe("openAt", () => {
  it("goes there on the open page", () => {
    const goTo = vi.fn();
    showOpenBook("walden", madeUpBook({ goTo }));
    openAt("walden", place);
    expect(goTo).toHaveBeenCalledExactlyOnceWith(place);
    expect(openScreen).not.toHaveBeenCalled();
    showOpenBook("walden", undefined);
  });

  it("opens the book, which takes the place once and only for itself", () => {
    openAt("walden", place);
    expect(openScreen).toHaveBeenCalledExactlyOnceWith("full.reader", { bookId: "walden" });
    expect(takeWantedPlace("walden")).toEqual(place);
    expect(takeWantedPlace("walden")).toBeUndefined();
    openAt("walden", place);
    expect(takeWantedPlace("dracula")).toBeUndefined();
    expect(takeWantedPlace("walden")).toBeUndefined();
  });

  it("leads to a second of a recording: in the player that is open, or by opening it", () => {
    const heard = { ...place, secondsBefore: 85 };
    openAt("walden", heard);
    expect(openScreen).toHaveBeenLastCalledWith("full.player", { bookId: "walden" });
    expect(takeWantedPlace("walden")).toEqual(heard);

    const goTo = vi.fn();
    leadInRecording(goTo.mockReturnValue(true));
    openAt("walden", heard);
    expect(goTo).toHaveBeenCalledExactlyOnceWith("walden", 85);
    expect(takeWantedPlace("walden")).toBeUndefined();
  });
});
