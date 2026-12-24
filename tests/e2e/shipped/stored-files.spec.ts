// The worker that keeps files, in the app as it ships: it is among the files for use without a connection, and the
// security policy lets it start. What it does in detail is tried in ../pages/storage.
import { expect, test } from "../support/test.ts";

/** The SHA-256 of nothing, from the published examples. */
const OF_NOTHING = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

test("the app keeps a file without a connection, also when it never kept one before", async ({
  page,
  context,
}) => {
  await page.goto("/#main.shelf");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  const outcome = await page.evaluate(async () => {
    // Its address has a hash in it, so it is looked up where the service worker keeps it.
    const [store = ""] = await caches.keys();
    const requests = await (await caches.open(store)).keys();
    const address = requests.map(({ url }) => url).find((url) => url.includes("/copy-worker-"));
    if (address === undefined) return "The service worker did not keep the worker.";
    // No screen of the app keeps a file yet, so the test speaks to the worker as the app does, about an empty file.
    // TODO(W1-15): import a book instead.
    const { port1, port2 } = new MessageChannel();
    return new Promise((resolve) => {
      port1.onmessage = ({ data }: MessageEvent<unknown>) => {
        resolve(data);
      };
      const worker = new Worker(address, { type: "module" });
      worker.onerror = () => {
        resolve("The worker did not start.");
      };
      worker.postMessage({ size: 0, line: port2 }, [port2]);
    });
  });
  expect(outcome).toEqual({ outcome: { ok: true, value: { fingerprint: OF_NOTHING, bytes: 0 } } });
});
