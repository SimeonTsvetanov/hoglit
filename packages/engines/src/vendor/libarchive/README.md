# libarchive, compiled

Unpacks a RAR and a 7z, which no browser can. `unpacker.js` is made from a few files of libarchive and xz and from `build/unpack.c`,
our small door to them. It is plain JavaScript and no WebAssembly, because the security policy of the app allows none.

| | |
|---|---|
| Source | https://www.libarchive.org, https://tukaani.org/xz, as Ubuntu keeps them |
| Versions | libarchive 3.8.11, xz 5.8.4; compiled with Emscripten 3.1.6 |
| Licences | BSD-2-Clause: `LICENSE`. The others: `NOTICE` |

| File | What it is | May be imported by |
|---|---|---|
| `unpacker.js` | what the compiler wrote | `engine.comic`, in a worker |
| `unpacker.d.ts` | its types, written by us | comes with the import |
| `build/unpack.c`, `build/build.sh` | our door in C, and the way to `unpacker.js` | — |
| `source.json` | the version, and the id that Git gives to each file that nobody may change by hand | — |

**What it does not unpack:** a "solid" RAR of version 3 or 4, a RAR from before 2002, and anything with a password.

**Why not a package:** `libarchive.js` 2.0.2, the only one with a licence that we take, is from January 2024, needs WebAssembly,
weighs 490 KB on its way to the reader and not 113, and has an OpenSSL in it (`docs/DECISIONS.md`, 0.26).

## To take a newer version

1. Write the version, the address and the sum of each source into `build/build.sh`, and compare the sum with the one that the authors
   have signed. Then `bash build/build.sh <empty folder>`.
2. Write the version into `source.json`, with what `git hash-object unpacker.js LICENSE` prints, and into the tables above.
   `LICENSE` is the file `COPYING` of libarchive.
3. `pnpm licences:write`, `pnpm verify` and `pnpm e2e`.
