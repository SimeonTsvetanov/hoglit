// What of the text of a frame is marked, and the hand of a reader who selects words there.

/** How long after a selection the pages have told it: they wait until it rests. */
export const SELECTION_TOLD_MS = 250;

/** Returns the words that lie on a colour now, a space between two marks, as the browser has been told to paint them. */
export function readMarked({ defaultView }: Document): string {
  const view = defaultView;
  if (view === null) return "";
  return [...view.CSS.highlights.values()]
    .flatMap((highlight) => [...highlight].map(String))
    .join(" ");
}

/** Returns the middle of the first marked words in the window. */
export function findMarked({ defaultView }: Document): { x: number; y: number } | undefined {
  const [highlight] = defaultView?.CSS.highlights.values() ?? [];
  const [range] = highlight ?? [];
  const around = defaultView?.frameElement?.getBoundingClientRect();
  if (range === undefined || around === undefined) return undefined;
  const { left, top, width, height } = (range as Range).getBoundingClientRect(); // because we make no other kind
  return { x: around.left + left + width / 2, y: around.top + top + height / 2 };
}

/** Selects the first place where these words stand in one text of the page, as the handles of a phone do: without a press. */
export function selectWords(frame: Document, words: string): void {
  const texts = frame.createTreeWalker(frame.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
    const start = node.nodeValue?.indexOf(words) ?? -1;
    if (start === -1) continue;
    frame.getSelection()?.setBaseAndExtent(node, start, node, start + words.length);
    return;
  }
  throw new Error(`The chapter does not say "${words}" in one piece.`);
}

/** Returns the middle of each handle under the selection, in the window. */
export function findHandles({
  defaultView,
}: Document): Partial<Record<string, { x: number; y: number }>> {
  const root = defaultView?.frameElement?.getRootNode() as ShadowRoot | undefined; // because the paginator keeps the frame in one
  const handles = root?.querySelectorAll<HTMLElement>("[data-handle]") ?? [];
  return Object.fromEntries(
    [...handles].map((handle) => {
      const box = handle.firstElementChild?.getBoundingClientRect() ?? new DOMRect();
      return [
        handle.dataset["handle"] ?? "",
        { x: box.x + box.width / 2, y: box.y + box.height / 2 },
      ];
    }),
  );
}
