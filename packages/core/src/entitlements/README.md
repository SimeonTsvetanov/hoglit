# core.entitlements

## What it is for
Says what each module costs the reader. The Free/Pro table is the only place that knows it, and no manifest repeats it.
So a module that can be switched off moves between Free and Pro with one row, without being touched.

## Its door
`@app/core/entitlements`, which is `index.ts`.
- `tierOf`: looks one module up. This is what other code calls. `Tier`: its answer, `free`, `pro` or `mixed`.
- `TIERS`: the table itself, for a list of everything that is Pro.
- `coreEntitlements`: the manifest.

## Hears and sends
Nothing, like every core module.

## Data it owns
None. Whether this reader has Pro is not known here: it arrives as `hasPro` in the options of `startRegistry`.

## Switches
None: it is a rule of the core. For the other modules its rows are one of the four switches. A `pro` module is off while
the reader does not have Pro. A `mixed` one always runs and locks its Pro part itself. `switchedOffBy` in
`shell.registry` puts the four together.

## How to extend it
- **To move a module between Free and Pro,** change its row in `tiers.ts`, add one, or remove it: a module without a
  row is free. Until T-13 change its `tier` in `docs/architecture/modules.mjs` too and run
  `node docs/architecture/build-maps.mjs`; `pnpm test` fails while the two differ. A module whose manifest says
  `switchedOff: "never"` cannot become `pro` as it is: first say there what the reader notices without it, or the app
  does not start.
- **To give a free sample of a Pro module,** make its row `mixed`; the module then decides where its Pro part begins. How
  a module asks for Pro comes with the first `mixed` module, `feature.stats` (wave 4); the counting of trials with the
  first one that has a trial, `feature.readlisten` (wave 6).

## How to remove it
It cannot be removed: `shell.registry` asks it at every start. Without a row in the table, everything is free.
