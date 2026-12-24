// Plays a drag from outside the browser: the events that a browser sends to the page, in its order. Only the DevTools
// protocol of Chromium can start a real one (../../support/outside-drag.ts), and the kit runs in every browser.
import type { HeldThing } from "@app/platform/files/kit";

/** Puts one thing into a drag, as browsers do. */
function put(data: DataTransfer, thing: HeldThing): void {
  switch (thing.kind) {
    case "file":
      data.items.add(new File([thing.text], thing.name));
      break;
    case "picture":
      // As from a window of another browser: a file and its address. Out of its own pages Chromium gives the address alone.
      data.items.add(new File(["…"], "cover.png", { type: "image/png" }));
      data.setData("text/uri-list", "https://example.com/cover.png");
      break;
    case "link":
      data.setData("text/uri-list", "https://example.com/");
      data.setData("text/plain", "https://example.com/");
      break;
    case "text":
      data.setData("text/plain", "A text");
      break;
    case "folder":
      break; // because no page can put one in; `hold` plays it
  }
}

/** Returns what a browser holds while these are dragged. */
function hold(things: readonly HeldThing[]): DataTransfer {
  const data = new DataTransfer();
  for (const thing of things) put(data, thing);
  const folders = things.filter(({ kind }) => kind === "folder");
  if (folders.length === 0) return data;
  const entries = folders.map((folder) => ({
    kind: "file",
    webkitGetAsEntry: () => ({ ...folder, isDirectory: true }),
  }));
  const played = {
    types: ["Files"],
    items: [...entries, ...data.items],
    getData: () => "",
    dropEffect: "none",
  };
  return played as unknown as DataTransfer; // because these are all the parts that the module reads
}

/** Sends one event to the element, as a browser would. Returns whether the page kept the browser from acting itself. */
function send(type: string, place: Element, data: DataTransfer): boolean {
  const event = new DragEvent(type, { bubbles: true, cancelable: true });
  // Given afterwards: the constructor takes no played one.
  Object.defineProperty(event, "dataTransfer", { value: data });
  return !place.dispatchEvent(event);
}

/** Holds things over one element after another. Every next one is entered before the last one is left. */
export function dragOver(things: readonly HeldThing[], places: readonly Element[]): DataTransfer {
  const data = hold(things);
  places.forEach((place, index) => {
    send("dragenter", place, data);
    const last = places[index - 1];
    if (last !== undefined) send("dragleave", last, data);
    send("dragover", place, data);
  });
  return data;
}

/** Takes away what was held over this element. */
export function dragAway(place: Element, data: DataTransfer): void {
  send("dragleave", place, data);
}

/** Lets go over this element. Returns whether the page kept the browser from opening what was dropped. */
export function letGo(place: Element, data: DataTransfer): boolean {
  const isClaimed = send("dragover", place, data);
  return send("drop", place, data) && isClaimed;
}
