// Which of the two tells the time of a book that a voice reads.
import type { PagesShown } from "@app/core/contracts";
import { placeAt } from "@app/core/notes/kit";
import { describe, expect, it, vi } from "vitest";
import { restWhileAloud } from "./rest-while-aloud.ts";

const page: PagesShown = { place: placeAt(1, 40), isEnd: false };

function begin() {
  const told: string[] = [];
  const say = (what: string) => vi.fn(() => void told.push(what));
  const session = {
    touch: say("touch"),
    turned: say("turned"),
    jumped: say("jumped"),
    hide: say("hide"),
    show: say("show"),
    close: say("close"),
  };
  return { told, session: restWhileAloud(session, () => page) };
}

describe("the session of the reader", () => {
  it("hears of every page while nobody reads aloud", () => {
    const { told, session } = begin();
    session.turned(page);
    session.hide();
    session.show();
    expect(told).toEqual(["turned", "hide", "show"]);
  });

  it("rests while a voice reads, and goes on at the page where that has ended", () => {
    const { told, session } = begin();
    session.readAloud(true);
    session.turned(page);
    session.hide();
    session.show();
    expect(told).toEqual(["hide"]);
    session.readAloud(false);
    expect(told).toEqual(["hide", "jumped", "show"]);
  });

  it("stays hidden when the voice ends with the screen off", () => {
    const { told, session } = begin();
    session.readAloud(true);
    session.hide();
    session.readAloud(false);
    session.readAloud(false);
    expect(told).toEqual(["hide", "jumped"]);
    session.show();
    expect(told.at(-1)).toBe("show");
  });
});
