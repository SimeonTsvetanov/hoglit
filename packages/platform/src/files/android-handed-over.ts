// Files from other apps on Android: shared with ours and opened with ours. The other half is
// android/app/src/main/java/com/hoglit/app/files.
import { giveFile } from "./given-file.ts";
import type { Delivery, GivenFile, RefusedItem } from "./port.ts";

/** How a page listens to Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface FilesBridge {
  /** One call that is answered again and again, or with `null` when it failed. */
  readonly nativeCallback: (
    plugin: "Files",
    method: "listen",
    options: object,
    answer: (handed: HandedOver | null) => void,
  ) => void;
}

/** What Kotlin says about one delivery. */
interface HandedOver {
  readonly way: "shareIn" | "openWith";
  readonly files: readonly {
    readonly name: string;
    /** Where the page can read it, an address of its own. Only until the app ends. */
    readonly address: string;
  }[];
}

/** Hands over what has come before, and from now on everything that comes. */
export function takeHandedOver(bridge: FilesBridge, deliver: (delivery: Delivery) => void): void {
  bridge.nativeCallback("Files", "listen", {}, (handed) => {
    if (handed !== null) void open(handed).then(deliver);
  });
}

/** Opens all files of a delivery, in their order. */
async function open({ way, files }: HandedOver): Promise<Delivery> {
  const opened = await Promise.all(files.map(openWhole));
  const refused: RefusedItem[] = opened.filter((one) => "error" in one);
  if (opened.length === 0) refused.push(refuse("")); // it was no file, or one that only the other app can read
  return { way, files: opened.filter((one) => "read" in one), refused };
}

/** Opens one file. The browser holds its bytes, on the disk when they are many: the other app may take its file back. */
export async function openWhole({
  name,
  address,
}: HandedOver["files"][number]): Promise<GivenFile | RefusedItem> {
  try {
    const answer = await fetch(address);
    if (!answer.ok || answer.body === null) return refuse(name);
    return giveFile(
      new File([await new Response(answer.body.pipeThrough(limitBytes())).blob()], name),
    );
  } catch (cause: unknown) {
    return refuse(name, cause);
  }
}

/** The bytes of the largest book that the app takes. Another app can go on giving bytes for ever. */
const MOST_BYTES = 2 * 1024 ** 3;

/** Lets so many bytes through, and then fails. */
function limitBytes(): TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>> {
  let passed = 0;
  return new TransformStream({
    transform: (part, out) => {
      passed += part.length;
      if (passed > MOST_BYTES) throw new Error(`It has more than ${String(MOST_BYTES)} bytes.`);
      out.enqueue(part);
    },
  });
}

function refuse(name: string, cause?: unknown): RefusedItem {
  return { name, error: { code: "FILE_NOT_READ", cause } };
}
