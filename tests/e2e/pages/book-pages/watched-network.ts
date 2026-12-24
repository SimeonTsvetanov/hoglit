// Playwright's `test` with a watched way out: the page goes through a proxy of ours, which leads nowhere and keeps a list.
//
// Listening to requests is not enough. A browser may open a connection before it asks for anything. Playwright does not
// see that, but the server at the other end does: it learns that somebody opened the book.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test as base } from "@playwright/test";

/** The way out of the browser. */
export interface WayOut {
  /** The settings that send the browser there. */
  readonly proxy: { readonly server: string; readonly bypass: string };
  /** Each `host:port` to which the browser wanted a connection. */
  readonly connections: readonly string[];
}

/** Playwright's `test`, with the {@link WayOut} of its page. */
export const test = base.extend<{ wayOut: WayOut }>({
  wayOut: async ({ baseURL }, use) => {
    const connections: string[] = [];
    const proxy = createServer((request, response) => {
      connections.push(request.url ?? "");
      response.writeHead(502).end();
    });
    // The browser asks so for a connection to an https address.
    proxy.on("connect", ({ url }, socket) => {
      connections.push(url ?? "");
      socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
    });
    await new Promise<void>((resolve) => proxy.listen(0, "localhost", resolve));
    const { port } = proxy.address() as AddressInfo; // because it listens to a port, and not to a file
    // Our own server is reached directly.
    const bypass = baseURL === undefined ? "" : new URL(baseURL).hostname;
    await use({ proxy: { server: `http://localhost:${String(port)}`, bypass }, connections });
    proxy.closeAllConnections();
    proxy.close();
  },
  proxy: async ({ wayOut }, use) => {
    await use(wayOut.proxy);
  },
});
