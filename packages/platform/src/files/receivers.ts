// Who gets what is dropped: every body keeps its receivers here.
import type { Delivery, FileReceiver } from "./port.ts";

/** The receivers of one body, and whether something is held over its window. */
export interface Receivers {
  /** Fulfils `receiveWith` of the port. */
  readonly add: (receiver: FileReceiver) => () => void;
  /** Tells whether a delivery would reach anyone now. */
  readonly isAnyone: () => boolean;
  /** Tells the newest receiver when this changes, and only then. */
  readonly setHover: (isOver: boolean) => void;
  /** Gives a delivery to the newest receiver. While there is none it waits for the first one, unless it is a drop. */
  readonly deliver: (delivery: Delivery) => void;
}

/** Creates an empty list of receivers. */
export function createReceivers(): Receivers {
  // Each call of `add` gets an object of its own, so one receiver added twice is also ended one at a time.
  const entries: { readonly receiver: FileReceiver }[] = [];
  let isHovered = false;
  let waiting: readonly Delivery[] = [];
  const newest = (): FileReceiver | undefined => entries.at(-1)?.receiver;
  return {
    add: (receiver) => {
      if (isHovered) newest()?.hover(false);
      const entry = { receiver };
      entries.push(entry);
      if (isHovered) receiver.hover(true);
      const early = waiting;
      waiting = [];
      for (const delivery of early) receiver.receive(delivery);
      return () => {
        const place = entries.indexOf(entry);
        if (place === -1) return; // ended before: `splice(-1, 1)` would end the newest one
        const wasNewest = entries.at(-1) === entry;
        entries.splice(place, 1);
        if (isHovered && wasNewest) newest()?.hover(true);
      };
    },
    isAnyone: () => entries.length > 0,
    setHover: (isOver) => {
      if (isOver === isHovered) return;
      isHovered = isOver;
      newest()?.hover(isOver);
    },
    deliver: (delivery) => {
      const receiver = newest();
      if (receiver !== undefined) receiver.receive(delivery);
      else if (delivery.way !== "drop") waiting = [...waiting, delivery];
    },
  };
}
