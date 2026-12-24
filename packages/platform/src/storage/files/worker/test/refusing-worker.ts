// The worker of ../copy-worker.ts on a device that goes wrong, for the tests in a browser. How it goes wrong is the name
// that the worker is started with. The file system itself stays the one of the browser.
import "../copy-worker.ts";
import { refusalError } from "../../test/bench.ts";
import type { Fault } from "../../test/private-folder-bench.ts";

// The compiler knows this name as the global of any worker; ours belongs to one page.
declare const self: DedicatedWorkerGlobalScope;

const fault = self.name as Fault; // because only private-folder-bench.ts starts this worker

if (fault === "cutOff") {
  // The file is written and never gets its name. The bench ends the worker as soon as it hears this.
  Object.assign(FileSystemFileHandle.prototype, {
    move: () => {
      self.postMessage("written");
      return new Promise(() => undefined);
    },
  });
} else {
  const write = Reflect.get(FileSystemSyncAccessHandle.prototype, "write");
  FileSystemSyncAccessHandle.prototype.write = function (this, piece: Uint8Array, options) {
    if (options?.at === 0) return write.call(this, piece, options);
    if (fault === "fullWithoutError") return write.call(this, piece.subarray(0, 2), options);
    throw refusalError(fault);
  };
}
