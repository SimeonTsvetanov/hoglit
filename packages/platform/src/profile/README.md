# platform.profile

## What it is for
The app's side of the profile on our server. It keeps this device and the server the same: the hedgehog, its room and its rewards, the time
of reading and, when the reader wants it, the list of books. Nothing here runs before the reader has signed in.

## Its door
`@app/platform/profile`: `openProfile`, which gives a `Profile`, and the address of our `SERVER`, with `CaughtUp` and `HeldPart`; the kind `SIGNED_IN` with `SIGNED_IN_ID`; the manifest
`platformProfile`. It is no port: it stands on those of `platform.net` and `platform.storage`.

## Hears and sends
Nothing. `feature.profile` says when to catch up.

## Data it owns
`signedIn`: the key to the profile, the last change that has come in, and a mark of every record that both sides had in common then. It goes
into no backup, and is gone when the reader signs out.

## Switches
None. Who does not sign in never meets it.

## How to extend it
**A new kind in the profile** is one line in `JOIN_RULES` of `core.sync`. Nothing here changes.
**How it works:** `catch-up.ts` has everything new from the server first and brings it in at once (`bring-in.ts`), then sends what is new here
(`look-around.ts`) in pieces. The server takes no record over one that this device has not seen, and another round then joins the two. Every
step can be broken off. `app/test/profile-on-two-devices.test.ts` tries it with the real server.

## How to remove it
Delete this folder, its door `./profile` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, its three codes in
`packages/core/src/contracts/errors.ts`, its line in `scripts/lint/deletion-of-facts.js`, the test named above, and `feature.profile`. Storage
step 30 stays.
