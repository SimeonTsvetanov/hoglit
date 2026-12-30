// Files that the reader opens with our app in a browser that knows how, which hands them to the page.
import { giveFile } from "./given-file.ts";
import type { Delivery, RefusedItem } from "./port.ts";

/** A file of another app that could not be read. */
export const NOT_READ: RefusedItem = { name: "", error: { code: "FILE_NOT_READ" } };

/** What the browser hands over with "Open with". The compiler does not know it yet. */
interface LaunchQueue {
  readonly setConsumer: (
    take: (launch: { readonly files?: readonly FileSystemFileHandle[] }) => void,
  ) => void;
}

/** Hands over what the reader opens with the app, in a browser that knows how. */
export function takeOpened(deliver: (delivery: Delivery) => void): void {
  const { launchQueue } = window as { readonly launchQueue?: LaunchQueue };
  launchQueue?.setConsumer(({ files: handles = [] }) => {
    if (handles.length === 0) return; // an ordinary start
    void Promise.allSettled(handles.map((handle) => handle.getFile())).then((opened) => {
      const files = opened.flatMap((one) => (one.status === "fulfilled" ? [one.value] : []));
      const refused = opened.flatMap((one, at) =>
        one.status === "rejected" ? [{ ...NOT_READ, name: handles[at]?.name ?? "" }] : [],
      );
      deliver({ way: "openWith", files: files.map(giveFile), refused });
    });
  });
}
