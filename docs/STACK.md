# STACK — versions and gotchas

**Verified:** 2026-12-22 with `npm view <pkg> version`, then installed and run together in this repository.
A version here equals the one in `package.json`, `app/package.json` and `pnpm-lock.yaml`; they change in one commit.
A later task adds a row when it installs something.

## Tools

| Package | Version | For | Notes |
|---|---|---|---|
| Node.js | 22.13+, 24 or 26+ | runs every tool | The range that ESLint 10 and Vitest 5 accept. Checked here on 22.23.5; the forge uses 24 LTS. |
| pnpm | 12.30.1 | workspace, supply-chain rules | Pinned with its hash in `packageManager`. |
| typescript (as `@typescript/native`) | 7.1.2 | the `tsc` command | Gotcha 1. |
| @typescript/typescript6 (as `typescript`) | 6.0.2 | the compiler API for lint | Gotcha 1. |
| vite | 8.4.5 | builds the web app | Installed in `app/` only. |
| vitest | 5.1.2 | unit tests | |
| eslint · @eslint/js | 10.17.0 · 10.0.1 | lint | |
| typescript-eslint | 8.77.0 | lint rules that know the types | Its peer range is `typescript >=4.8.4 <6.1.0`. |
| globals | 17.15.1 | names of Node's globals, for lint of `.js` and `.mjs` | |
| prettier | 3.10.3 | formatting | Not Markdown and not `docs/architecture` (`.prettierignore`). |

All of these are MIT or Apache-2.0 and none ships to the reader. Three packages they bring have other licences, all
build only: `lightningcss` (MPL-2.0, from Vite), `minimatch` and `@isaacs/nonrecursive-glob-match` (BlueOak-1.0.0).
The licence list of T-03 has to name all three.

## How the workspace is set up

- **The same pnpm everywhere.** On Node 22 and 24 run `corepack enable` once. Node 26 no longer ships corepack:
  install any pnpm from version 10 on. Both ways read `packageManager` and run 12.30.1.
- **The same Node range everywhere.** `engines` in `package.json` names it and `engineStrict: true` makes a Node
  outside it stop the install, not only warn. To update it: `corepack use pnpm@<version>`, which writes the new hash.
- **Exact versions.** `savePrefix: ""` makes `pnpm add` write `1.2.3`. The forge template uses `^` ranges; exact ones
  keep this table true. Our own packages refer to each other with `workspace:^`.
- **Supply chain** (`pnpm-workspace.yaml`): a version must be a day old, its proof of origin may not get weaker,
  dependencies come only from the registry, no install script runs. An exception is one exact version and needs a line
  in `DECISIONS.md`.
- **Packages** are named `@app/<layer>`: private, never published, without the brand name.
- **A package's `exports` points at its TypeScript source**, not at a built `dist/`. Vite, Vitest and lint read the
  source, so they need no build first. `tsc -b` writes only type declarations, into each layer's `.tsbuild/`.
- **One `tsconfig.json` per package**, listing in `references` only the layers it may import. Lint uses the same
  files (`projectService`), so it sees a package exactly as `tsc` does. Four of the six layers are a package each.
  Shell and feature share the package `app/`, so the compiler cannot keep a shell file from importing a feature:
  that border is kept by the structure check of T-04, and by T-08 if the two get a project each.
- **A failed type-check writes nothing** (`noEmitOnError`): no half-made declaration files are left in the tree.
- **Unit tests** are `*.test.ts` or `*.test.tsx` beside the code, in `edge/test/` or in `scripts/`. A `*.spec.ts`
  file is a browser flow for Playwright and is not run by Vitest.
- **The build target is ES2024**, the same as the type-check target, so the checked code is the shipped code. The
  list of supported browsers is not decided yet; it is written here when the PWA shell is built.
- **Size limits in lint** (300 lines a file, 60 a function) do not count blank lines and comments; tests are exempt.

## How `pnpm verify` grows (order: PLAN §8)

`generate → lint → typecheck → test → docs:check → structure → module-check → build`

| Step | Added by |
|---|---|
| lint, typecheck, test, build | T-02, in place |
| structure | T-04 |
| module-check | T-05 |
| generate | T-13 |
| docs:check | T-14 |

Formatting is part of the lint step (`eslint` and then `prettier --check`), so a badly formatted file fails
`verify`. PLAN §8 names no step for it; lint is where a reader expects it. `pnpm format` repairs the files.

## Gotchas

1. **Two TypeScripts.** typescript-eslint does not accept TypeScript 7 yet (checked again with 7.1.2). So the name
   `typescript` holds version 6 for lint, and `@typescript/native` holds version 7. `tsc` is 7, `tsc6` is 6.
2. **`fsevents` has an install script** (Vite's helper on macOS). pnpm 12 stops on a script nobody decided about, so
   `allowBuilds` says `false`; the package ships a ready-made binary.
3. **`defineConfig` from `eslint/config`** replaces `tseslint.config`, which typescript-eslint marks as deprecated.
