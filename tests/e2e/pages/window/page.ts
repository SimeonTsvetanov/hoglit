// The web body of platform.window in a real browser: one promise of its kit at a time, and what it reads.
import { WINDOW_KIT } from "@app/platform/window/kit";
import type { WindowPort, WindowShape } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";

declare global {
  interface Window {
    /** Given by the spec: only the test can reshape the window of the browser. */
    readonly reshape: (shape: WindowShape) => Promise<void>;
    /** Runs a promise of the kit on a body of its own. Rejects when it is broken. */
    runWindowPromise: (promise: string) => Promise<void>;
    /** Tells what one body, made at the first call, gives now. */
    readWindow: () => WindowShape;
    /** Sends a resize that changes nothing, as a browser may beside another event, and tells what the body made of it. */
    repeatResize: () => { readonly isSameObject: boolean; readonly calls: number };
  }
}

window.runWindowPromise = async (promise) => {
  const check = WINDOW_KIT.find((one) => one.promise === promise);
  if (check === undefined) throw new Error(`The kit has no promise "${promise}".`);
  await check.run({ body: createWebWindow(), reshape: window.reshape });
};

let madeBody: WindowPort | undefined;
const theBody = (): WindowPort => (madeBody ??= createWebWindow());
window.readWindow = () => theBody().current();
window.repeatResize = () => {
  const { current, subscribe } = theBody();
  const before = current();
  let calls = 0;
  const stop = subscribe(() => {
    calls += 1;
  });
  window.dispatchEvent(new Event("resize"));
  stop();
  return { isSameObject: current() === before, calls };
};
