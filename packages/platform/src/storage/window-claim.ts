// How a window of a browser holds a name: with a lock of the browser (Web Locks). The browser takes the lock back when the
// window is gone, also after a crash, and no record could tell that.
import type { Claim } from "./port.ts";

/**
 * Takes the lock with this name, if nobody has it.
 *
 * Rejects where the browser has no locks: only on a page without https, which readers never see.
 */
export function claimInBrowser(name: string): Promise<Claim | undefined> {
  return new Promise((resolve, reject) => {
    const end = Promise.withResolvers<undefined>();
    // The lock lasts as long as the promise that the callback returns.
    const request = navigator.locks.request(name, { ifAvailable: true }, (lock) => {
      if (lock === null) {
        resolve(undefined);
        return undefined;
      }
      const release = async (): Promise<void> => {
        end.resolve(undefined);
        await request;
      };
      resolve({ release });
      return end.promise;
    });
    request.catch(reject);
  });
}
