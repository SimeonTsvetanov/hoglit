// The widget on the home screen of a phone. The modules say what it shows, with every word and picture finished; Kotlin keeps that and
// shows it, also while the app is closed: widget/WidgetPlugin.kt. It is told even while there is none, so that one that the reader
// puts there tomorrow has something to show at once.
import type { FollowWidget, WidgetView } from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";
import type { Words } from "./shell/words/index.ts";

/** The way to Kotlin that Capacitor puts into the page, as far as it is used here. */
export interface WidgetBridge {
  readonly nativePromise: (
    plugin: "Widget",
    method: "known" | "show",
    options: object,
  ) => Promise<unknown>;
}

/** Lets the modules tell the widget what it shows, from now on. */
export async function followWidget(
  bridge: WidgetBridge,
  registry: Registry,
  words: Words,
): Promise<void> {
  // because both halves are ours and are released together
  const { pictures } = (await bridge.nativePromise("Widget", "known", {})) as {
    pictures: readonly string[];
  };
  const show = createShow(bridge, new Set(pictures));
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.widget"] : undefined;
    const follow = (await load?.()) as FollowWidget | undefined; // because `Feature` has checked the slot
    follow?.({ context: registry.contextOf(module.id), words, show });
  }
}

/** Sends one view after the other, and draws only the pictures that Kotlin does not have yet. */
function createShow(
  { nativePromise }: WidgetBridge,
  known: ReadonlySet<string>,
): (view: WidgetView) => void {
  let shown = "";
  let last = Promise.resolve();
  const send = async ({ pictures, ...told }: WidgetView): Promise<void> => {
    const view = JSON.stringify(told);
    if (view === shown) return;
    const fresh = [...pictures].filter(([name]) => !known.has(name));
    const drawn = await Promise.all(
      fresh.map(async ([name, draw]) => [name, await toBase64(await draw())]),
    );
    await nativePromise("Widget", "show", { view, pictures: Object.fromEntries(drawn) as object });
    shown = view;
    known = new Set(pictures.keys()); // it forgets the others
  };
  return (view) => {
    last = last
      .then(() => send(view))
      .catch((cause: unknown) => {
        console.warn("The widget keeps what it shows:", cause);
      });
  };
}

function toBase64(picture: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    // Always: a picture that was drawn a moment ago can be read.
    reader.addEventListener("loadend", () => {
      const address = typeof reader.result === "string" ? reader.result : "";
      resolve(address.slice(address.indexOf(",") + 1));
    });
    reader.readAsDataURL(picture);
  });
}
