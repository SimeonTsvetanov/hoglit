// The check "keyboard": a screen can be used and left without a pointer. It runs last, because Escape closes the screen.
import { APP_LANGUAGES } from "@app/core/contracts";
import { layersWords } from "../../../../app/src/shell/layers/words.ts";
import type { ArrowKey } from "./browser-checks.ts";
import { controlsOf, type Drawn, nameOf } from "./drawn.ts";
import { isStop, type Stop, walkWithTab } from "./tab-walk.ts";
import { becomesTrue, wait } from "./waiting.ts";

const ARROW_KEYS: readonly ArrowKey[] = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];

/** How long a screen that may not close is watched after Escape, in milliseconds. */
const TIME_TO_CLOSE = 100;

/** Finds controls that no key reaches, a walk in a strange order, a trap, and an Escape that loses the way. */
export async function findKeyboardFaults(screen: Element): Promise<readonly string[]> {
  const start = document.activeElement;
  if (!isStop(start) || !screen.contains(start)) {
    return [
      "The focus is not in the screen after it opened. Give its heading the focus: Screen of shell.layers does.",
    ];
  }
  const inWalk = await findWalkFaults(screen, start);
  // The walk ended in the browser's own bar. A reader presses Escape from inside the screen.
  start.focus();
  return [...inWalk, ...(await findEscapeFaults(screen))];
}

async function findWalkFaults(screen: Element, start: Stop): Promise<readonly string[]> {
  const faults: string[] = [];
  const stops: Stop[] = [];
  for await (const stop of walkWithTab(screen)) {
    // A browser without a bar of its own, as in a test, goes on at the beginning of the page. A reader's Tab does not.
    if (standsBefore(stop, start)) continue;
    const before = stops.at(-1);
    if (before && goesBack(before.getBoundingClientRect(), stop.getBoundingClientRect())) {
      faults.push(
        `Tab goes from ${nameOf(before)} back to ${nameOf(stop)}, which is drawn before it. ` +
          `Write them in the order in which they are read.`,
      );
    }
    stops.push(stop);
  }
  // After its last stop Tab goes on to the browser. When the focus is still here, it has only gone round.
  const isTrap = stops.length > 0 && screen.contains(document.activeElement);
  const trap = `Tab goes round in the screen and never leaves it. Do not take the key with preventDefault.`;
  // An alert begins on its first button, which the walk leaves at once.
  const missed = await findMissed(screen, [start, ...stops]);
  return [
    ...faults,
    ...missed.map((control) => describeMissed(control, start)),
    ...(isTrap ? [trap] : []),
  ];
}

/** Up, or to the left in the same row. Up and to the right is the top of the next column. */
function goesBack(before: DOMRect, now: DOMRect): boolean {
  const isAbove = now.bottom <= before.top;
  const isInRow = now.top < before.bottom && now.bottom > before.top;
  return (isAbove && now.left < before.right) || (isInRow && now.right <= before.left);
}

/** In a group such as radio buttons or a toolbar one control is a Tab stop, and the arrow keys go to the others. */
async function findMissed(screen: Element, stops: readonly Stop[]): Promise<readonly Drawn[]> {
  const missed = controlsOf(screen).filter(({ element }) => !stops.some((one) => one === element));
  if (missed.length === 0) return [];
  // The loop also visits what is added while it runs, so it goes on from each control that an arrow key has found.
  const reached = new Set<Stop>(stops);
  for (const from of reached) {
    for (const key of ARROW_KEYS) {
      from.focus();
      await window.pressKey(key);
      const to = document.activeElement;
      if (isStop(to) && screen.contains(to)) reached.add(to);
    }
  }
  return missed.filter(({ element }) => !(isStop(element) && reached.has(element)));
}

function describeMissed({ element, name }: Drawn, start: Stop): string {
  return standsBefore(element, start)
    ? `${name} stands before ${nameOf(start)}, which gets the focus, so Tab passes it by. Write it after that.`
    : `Neither Tab nor an arrow key reaches ${name}. Use a button, a link or a field, no tabindex.`;
}

function standsBefore(element: Element, start: Stop): boolean {
  return (start.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
}

async function findEscapeFaults(screen: Element): Promise<readonly string[]> {
  const labels = await readCloseLabels();
  const findClose = (): string | undefined => {
    const texts = controlsOf(screen).map(
      // The X has its word only for a screen reader.
      ({ element }) => element.getAttribute("aria-label") ?? element.textContent.trim(),
    );
    return labels.find((label) => texts.includes(label));
  };
  let close = findClose();
  if (close === undefined) {
    // It may stand in something folded, as in the bars over a book: one press away is offered too.
    for (const { element } of controlsOf(screen)) {
      if (element.ariaExpanded === "false" && element instanceof HTMLElement) element.click();
    }
    await becomesTrue(() => findClose() !== undefined);
    close = findClose();
  }
  await window.pressKey("Escape");
  if (close !== undefined) {
    const isClosed = await becomesTrue(() => !screen.isConnected);
    if (!isClosed) {
      return [
        `The screen has “${close}”, but Escape does not close it. Draw it with Screen or Alert.`,
      ];
    }
  } else {
    await wait(TIME_TO_CLOSE);
    if (!screen.isConnected) {
      return [`Escape closes the screen, which offers no “${labels[0]}”. Offer it, or stay open.`];
    }
  }
  const hasPlace = await becomesTrue(() => !!document.activeElement?.closest("[data-screen]"));
  return hasPlace
    ? []
    : ["The focus is nowhere after Escape. Give it to the button that opened the screen."];
}

/** What the button of the shell says that Escape stands for, in the language of the page: on a screen, and on an alert. */
async function readCloseLabels(): Promise<readonly [string, string]> {
  const language = APP_LANGUAGES.find((one) => one === document.documentElement.lang) ?? "en";
  const { close, cancel } = (await layersWords[language]()).default;
  return [close, cancel];
}
