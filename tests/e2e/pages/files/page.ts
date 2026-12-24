// The web body of platform.files in a real browser: one promise of its kit at a time, and what a spec does by itself.
import type { FilesPort } from "@app/platform/files";
import { FILES_KIT, type FilesBench, type HeldFile } from "@app/platform/files/kit";
import { createWebFiles } from "@app/platform/files/web";
import { dragAway, dragOver, letGo } from "./played-drag.ts";

/** The one body of this page: it listens to the window from now on, as in the app. */
const files = createWebFiles();

function find(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`The page has no ${selector}. Add it to index.html.`);
  return found;
}

const places = [find("#text"), find("#place")];
const place = find("#place");

/** Taps the button for real, which only the test can do. */
async function tap(act: () => void): Promise<void> {
  find("#add").onclick = act;
  await window.tapAdd();
}

function createBench(body: FilesPort): FilesBench {
  let held = new DataTransfer();
  return {
    body,
    tap,
    choose: (chosen) => window.chooseFiles(chosen),
    hold: (things) => {
      held = dragOver(things, places);
      return Promise.resolve();
    },
    takeAway: () => {
      dragAway(place, held);
      return Promise.resolve();
    },
    drop: (things) => Promise.resolve(letGo(place, dragOver(things, places))),
    loseFiles: () => {
      // The standard names this error for a file that is not there any more.
      Blob.prototype.arrayBuffer = () => Promise.reject(new DOMException("Gone", "NotFoundError"));
      return Promise.resolve();
    },
  };
}

/** Runs a promise of the kit. Rejects when the body breaks it. */
async function runPromise(promise: string, body: "real" | "broken"): Promise<void> {
  const check = FILES_KIT.find((one) => one.promise === promise);
  if (check === undefined) {
    throw new Error(`The kit has no promise "${promise}". Copy its sentence from FILES_KIT.`);
  }
  const deaf: FilesPort = { ...files, receiveWith: () => () => undefined };
  await check.run(createBench(body === "real" ? files : deaf));
}

/** What the page has received since `listen`, in a form that a spec can read. */
interface Received {
  readonly files: { readonly name: string; readonly read: string }[];
  readonly refused: string[];
  readonly hovers: boolean[];
}

/** Receives from now on. The list grows with every delivery. */
function listen(): Received {
  const received: Received = { files: [], refused: [], hovers: [] };
  files.receiveWith({
    receive: (delivery) => {
      received.refused.push(
        ...delivery.refused.map(({ name, error }) => `${error.code} ${name}`.trim()),
      );
      for (const file of delivery.files) {
        void file.read(0, file.size).then((part) => {
          const read = part.ok ? new TextDecoder().decode(part.value) : part.error.code;
          received.files.push({ name: file.name, read });
        });
      }
    },
    hover: (isOver) => received.hovers.push(isOver),
  });
  return received;
}

const filesPage = { files, runPromise, listen };

declare global {
  interface Window {
    /** Given by the spec of the kit: a real tap on the button. */
    readonly tapAdd: () => Promise<void>;
    /** Given by the spec of the kit: chooses in the open file window, or closes it when the list is empty. */
    readonly chooseFiles: (chosen: readonly HeldFile[]) => Promise<void>;
    /** What a spec may call inside the browser. */
    filesPage: typeof filesPage;
  }
}

window.filesPage = filesPage;
