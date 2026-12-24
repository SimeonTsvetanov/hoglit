// The names of Node that the declarations of music-metadata and its strtok3 speak of. A browser has none of these, and nothing
// here calls what needs them. They are here because this package checks the declarations of its libraries too.
declare namespace NodeJS {
  type CallSite = unknown;
}

declare module "node:stream" {
  export type Readable = never;
}

declare module "node:stream/web" {
  export type ReadableStream<Chunk> = globalThis.ReadableStream<Chunk>;
}
