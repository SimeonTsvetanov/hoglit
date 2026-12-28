// The time of a passing note, and what ends it sooner. That it is seen to fade is shown in a browser.
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import type { letNotePass as LetNotePass } from "./passing-note.ts";

// Whether anything may move is read from the styles, which Node has not. Here it may, unless a test says otherwise.
const look = vi.hoisted(() => ({ isStill: vi.fn(() => false) }));
vi.mock("../look/index.ts", () => look);

/** A piece of the page, as far as a note looks at it: what lies in it, and what it hears. */
class PieceOfTest extends EventTarget {
  readonly #inside: readonly PieceOfTest[];

  constructor(...inside: readonly PieceOfTest[]) {
    super();
    this.#inside = inside;
  }

  /** In the page, unless a test takes it out. */
  isConnected = true;

  contains(other: unknown): boolean {
    return other === this || this.#inside.some((piece) => piece.contains(other));
  }
}

/** A fade that the test lets end. A browser rejects `finished` when a fade is cancelled. */
function createFade() {
  const { promise: finished, resolve: end, reject } = Promise.withResolvers<undefined>();
  const cancel = vi.fn(() => {
    reject(new DOMException("The fade was cancelled", "AbortError"));
  });
  return { finished, cancel, end };
}

/** A note that can fade, with two buttons in it. */
function createNote() {
  const buttons = { button: new PieceOfTest(), otherButton: new PieceOfTest() };
  const fade = createFade();
  const animate = vi.fn<(...asked: unknown[]) => typeof fade>(() => fade);
  return Object.assign(new PieceOfTest(...Object.values(buttons)), buttons, { fade, animate });
}

/** The window of the test, with the clock of the test. */
let page: EventTarget;
/** What the test puts in the place of `document`: only where the focus is. */
let focus: { activeElement: PieceOfTest | null };
let note: ReturnType<typeof createNote>;
let elsewhere: PieceOfTest;
let onGone: Mock<() => void>;

/** A fresh one for each test, as after a start of the app: it follows the keys and fingers of its own window. */
let letNotePass: typeof LetNotePass;

/** Lets a note of the test pass, which may be one that cannot fade. */
const letPass = (passing: PieceOfTest = note, ...staysMs: readonly number[]): (() => void) =>
  letNotePass(passing as unknown as HTMLElement, onGone, ...staysMs); // because a note is asked no more than this

beforeEach(async () => {
  vi.useFakeTimers();
  look.isStill.mockReturnValue(false); // an answer given in one test stays for the next ones otherwise
  // Taken after the line above: these are the timers that the test moves.
  page = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
  focus = { activeElement: null };
  note = createNote();
  elsewhere = new PieceOfTest();
  onGone = vi.fn();
  vi.stubGlobal("window", page);
  vi.stubGlobal("Node", PieceOfTest);
  vi.stubGlobal("document", focus);
  vi.resetModules();
  ({ letNotePass } = await import("./passing-note.ts"));
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

/** A finger or a mouse goes down on this. The window hears it first, as in a browser. */
function touch(on: EventTarget): void {
  const down = new Event("pointerdown");
  Object.defineProperty(down, "target", { value: on });
  page.dispatchEvent(down);
}

/** The reader stands on the button of the note with the keys, and its time passes. Returns what ends it. */
async function holdWithKeys(): Promise<() => void> {
  page.dispatchEvent(new Event("keydown"));
  focus.activeElement = note.button;
  const end = letPass();
  await pass(5000);
  return end;
}

/** Moves the focus as a browser does: the note hears that it leaves a button and where it goes, and nothing has it meanwhile. */
function moveFocus(to: PieceOfTest): void {
  const from = focus.activeElement;
  focus.activeElement = null;
  if (from !== null && note.contains(from)) {
    const left = new Event("focusout");
    Object.defineProperty(left, "relatedTarget", { value: to });
    note.dispatchEvent(left);
  }
  focus.activeElement = to;
}

/** Lets the fade end, and what waits for it run. */
async function endFade(): Promise<void> {
  note.fade.end(undefined);
  await pass(0);
}

describe("letNotePass", () => {
  it("lets the note fade after five seconds, and says that it is gone when it has faded, once", async () => {
    letPass();
    await pass(4999);
    expect(note.animate).not.toHaveBeenCalled();
    await pass(1);
    // It stays as it has faded until it is taken out: without this it would be seen again for a moment.
    expect(note.animate).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      expect.objectContaining({ fill: "forwards" }),
    );
    await pass(60_000);
    expect(onGone).not.toHaveBeenCalled();
    await endFade();
    expect(onGone).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("lets it stay for the time that it is given", async () => {
    letPass(note, 2500);
    await pass(2499);
    expect(note.animate).not.toHaveBeenCalled();
    await pass(1);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it.each([
    ["another piece of the page", () => elsewhere],
    ["the window itself", () => page],
  ])("lets it go at once with a touch on %s", async (_, where) => {
    letPass();
    await pass(1000);
    touch(where());
    expect(note.animate).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    expect(onGone).not.toHaveBeenCalled();
    await endFade();
    expect(onGone).toHaveBeenCalledOnce();
  });

  it("lets it stay with a touch on the note or on its button, and its time goes on", async () => {
    letPass();
    await pass(1000);
    touch(note);
    touch(note.button);
    await pass(3999);
    expect(note.animate).not.toHaveBeenCalled();
    await pass(1);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("says it once when the note is touched again while it fades", async () => {
    letPass();
    await pass(500);
    touch(elsewhere);
    touch(elsewhere);
    await pass(5000);
    touch(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
    await endFade();
    touch(elsewhere);
    await pass(5000);
    expect(onGone).toHaveBeenCalledOnce();
  });
});

describe("a note that has the focus", () => {
  it("stays for a reader who used a key last, until the focus leaves it", async () => {
    await holdWithKeys();
    await pass(60_000);
    expect(note.animate).not.toHaveBeenCalled();
    moveFocus(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
    await endFade();
    expect(onGone).toHaveBeenCalledOnce();
  });

  it("stays when the focus moves on inside it", async () => {
    await holdWithKeys();
    moveFocus(note.otherButton);
    expect(note.animate).not.toHaveBeenCalled();
    moveFocus(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("goes with a touch elsewhere all the same", async () => {
    await holdWithKeys();
    touch(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("goes after its time when a finger came after the key, also one on the note", async () => {
    page.dispatchEvent(new Event("keydown"));
    focus.activeElement = note.button;
    letPass();
    touch(note.button);
    await pass(5000);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("goes after its time when no key was used: a script gave the focus to its button", async () => {
    focus.activeElement = note.button;
    letPass();
    await pass(5000);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("stays for a reader whose press was a click with no pointer before it, as a screen reader sends it", async () => {
    // The time of an event is that of the computer, which the clock of the test does not move: it is given here.
    const click = new Event("click");
    Object.defineProperty(click, "timeStamp", { value: click.timeStamp + 60_000 });
    page.dispatchEvent(click);
    focus.activeElement = note.button;
    letPass();
    await pass(60_000);
    expect(note.animate).not.toHaveBeenCalled();
    moveFocus(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("is not held by the click of a finger, which comes right after its touch", async () => {
    touch(elsewhere);
    page.dispatchEvent(new Event("click"));
    focus.activeElement = note.button;
    letPass();
    await pass(5000);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("is not held by a key while the focus is elsewhere", async () => {
    letPass();
    page.dispatchEvent(new Event("keydown"));
    focus.activeElement = elsewhere;
    await pass(5000);
    expect(note.animate).toHaveBeenCalledOnce();
  });
});

/** A pointer comes over the note or leaves it. */
function point(kind: "pointerenter" | "pointerleave", pointerType: string): void {
  note.dispatchEvent(Object.assign(new Event(kind), { pointerType }));
}

describe("a note under a mouse", () => {
  it("stays while the mouse rests on it, and goes when the mouse leaves it after its time", async () => {
    letPass();
    point("pointerenter", "mouse");
    await pass(60_000);
    expect(note.animate).not.toHaveBeenCalled();
    point("pointerleave", "mouse");
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("has the rest of its time when the mouse leaves it before that", async () => {
    letPass();
    point("pointerenter", "mouse");
    await pass(1000);
    point("pointerleave", "mouse");
    await pass(3999);
    expect(note.animate).not.toHaveBeenCalled();
    await pass(1);
    expect(note.animate).toHaveBeenCalledOnce();
  });

  it("is not held by a finger: a phone goes on saying that it is there", async () => {
    letPass();
    point("pointerenter", "touch");
    await pass(5000);
    expect(note.animate).toHaveBeenCalledOnce();
  });
});

describe("a note that has just appeared", () => {
  it("stays with a touch elsewhere in its first half second: the second tap of a double tap takes nothing away", async () => {
    letPass();
    await pass(499);
    touch(elsewhere);
    expect(note.animate).not.toHaveBeenCalled();
    await pass(1);
    touch(elsewhere);
    expect(note.animate).toHaveBeenCalledOnce();
  });
});

describe.each([
  ["when nothing may move", true, () => note],
  ["that has no animate()", false, () => new PieceOfTest()],
])("a note %s", (_, isStill, passing) => {
  it("is said to be gone after its time, without a fade", async () => {
    look.isStill.mockReturnValue(isStill);
    letPass(passing());
    await pass(4999);
    expect(onGone).not.toHaveBeenCalled();
    await pass(1);
    expect(onGone).toHaveBeenCalledOnce();
    expect(note.animate).not.toHaveBeenCalled();
  });

  it("is said to be gone with a touch elsewhere, once", async () => {
    look.isStill.mockReturnValue(isStill);
    letPass(passing());
    await pass(500);
    touch(elsewhere);
    touch(elsewhere);
    await pass(5000);
    expect(onGone).toHaveBeenCalledOnce();
    expect(note.animate).not.toHaveBeenCalled();
  });
});

describe("the function that letNotePass returns", () => {
  it("ends it before its time: nothing is said, no timer is left, and no touch is heard", async () => {
    const end = letPass();
    await pass(1000);
    end();
    expect(vi.getTimerCount()).toBe(0);
    touch(elsewhere);
    await pass(60_000);
    expect(note.animate).not.toHaveBeenCalled();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("ends a fade that has begun: the note has its look again, and nothing is said", async () => {
    const end = letPass();
    await pass(500);
    touch(elsewhere);
    end();
    expect(note.fade.cancel).toHaveBeenCalledOnce();
    await pass(60_000);
    expect(onGone).not.toHaveBeenCalled();
  });

  it("lets a note go on fading that has left the page with its sheet", async () => {
    const end = letPass();
    await pass(500);
    touch(elsewhere);
    note.isConnected = false;
    end();
    expect(note.fade.cancel).not.toHaveBeenCalled();
    await endFade();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("ends a note that the focus holds: nothing happens when the focus leaves it", async () => {
    const end = await holdWithKeys();
    end();
    moveFocus(elsewhere);
    await pass(60_000);
    expect(note.animate).not.toHaveBeenCalled();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("ends it in the moment before it is said to be gone", async () => {
    look.isStill.mockReturnValue(true);
    const end = letPass();
    await pass(500);
    touch(elsewhere);
    end();
    await pass(60_000);
    expect(onGone).not.toHaveBeenCalled();
  });

  it("does nothing more when it is called again, or after the note is gone", async () => {
    const end = letPass();
    await pass(500);
    touch(elsewhere);
    await endFade();
    end();
    end();
    await pass(60_000);
    expect(onGone).toHaveBeenCalledOnce();
  });
});
