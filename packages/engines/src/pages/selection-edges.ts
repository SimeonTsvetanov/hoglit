// Where a selection begins and ends on the page: the handles stand there.
import { boxesOf } from "./frame-text.ts";
import type { Edge, EdgeName } from "./selection-handles.ts";

/** Returns where the first and the last letter of a text end, in the window. Nothing while they have no box. */
export function edgesOf(range: Range): Readonly<Record<EdgeName, Edge>> | undefined {
  const [from, to] = [boxesAtEdge(range, "from")[0], boxesAtEdge(range, "to").at(-1)];
  const frame = range.startContainer.ownerDocument?.defaultView;
  const box = frame?.frameElement?.getBoundingClientRect();
  if (!from || !to || !frame || !box) return undefined;
  const isMirrored = (node: Node): boolean =>
    node.parentElement !== null && frame.getComputedStyle(node.parentElement).direction === "rtl";
  const edge = ({ left, right, bottom, height }: DOMRect, isRight: boolean): Edge => ({
    x: box.left + (isRight ? right : left),
    y: box.top + bottom,
    height,
  });
  return {
    from: edge(from, isMirrored(range.startContainer)),
    to: edge(to, !isMirrored(range.endContainer)),
  };
}

/** Returns the boxes of the first or the last letter of a range that can be seen: spaces between two lines have none. */
function boxesAtEdge(range: Range, edge: "from" | "to"): readonly DOMRect[] {
  const { startContainer, startOffset, endContainer, endOffset } = range;
  const { ownerDocument: frame } = startContainer;
  if (frame === null) return [];
  const texts = frame.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  const step = edge === "from" ? 1 : -1;
  const letter = frame.createRange();
  let node: Node | null = edge === "from" ? startContainer : endContainer;
  texts.currentNode = node;
  while (node !== null && range.intersectsNode(node)) {
    const first = node === startContainer ? startOffset : 0;
    const last = (node === endContainer ? endOffset : (node.nodeValue?.length ?? 0)) - 1;
    for (let at = edge === "from" ? first : last; at >= first && at <= last; at += step) {
      letter.setStart(node, at);
      letter.setEnd(node, at + 1);
      const boxes = boxesOf(letter);
      if (boxes.length > 0) return boxes;
    }
    node = edge === "from" ? texts.nextNode() : texts.previousNode();
  }
  return [];
}

/** Says whether an edge is on the page that is shown: the letters of all others lie beside it. */
export function isOnPage({ x }: Edge, host: HTMLElement): boolean {
  const { left, right } = host.getBoundingClientRect();
  return x >= left && x <= right;
}
