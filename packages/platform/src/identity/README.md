# platform.identity

## What it is for
Lets a reader sign in with a Google account they already have. It brings a proof of which account that is, for our server alone: no
name, no address, no password. The app works without it, and nothing here runs before the reader taps the button.

## Its door
`@app/platform/identity`: `identityPort` and `IdentityPort`, with `ask` and `takeAnswer`; `IdentityProof`; `keepAnswer` with
`ReturnedWindow`, for the page that Google sends the reader back to; the manifest `platformIdentity`.
The bodies: `createWebIdentity` with `GoogleApp` and `SignInWindow` from `./identity/web`, `createAndroidIdentity` with `IdentityBridge` and
`SignInAnswer` from `./identity/android`; `createLateIdentity` from `./identity/late` loads one of them with the first sign-in. The kit, for tests:
`IDENTITY_KIT` with `IdentityBench`, `MadeUpReader` and `MADE_UP_PROOF` from `./identity/kit`.

## Hears and sends
Nothing. The proof goes back to the one who asked.

## Data it owns
None. On the web the question waits in `sessionStorage` while the page is at Google, and the answer until the app takes it.

## Switches
None. Who does not sign in never meets it.

## How to extend it
**Another account,** such as that of Apple on an iPhone: a second value of `with` in `IdentityProof`, a body that brings it, and its check in
`edge/src/signing-in`. **The Android half** is `android/app/src/main/java/com/hoglit/app/identity`.
**The numbers of the app at Google** stand in `app/src/server.ts`. They are public; the secret that Google shows beside them is not used and
belongs nowhere.

## How to remove it
Delete this folder, the folder in Kotlin with its line in `MainActivity.kt`, its five doors `./identity` in `packages/platform/package.json`, its
two lines in `app/src/modules.ts`, the field `identity` in `app/src/start-app.ts` and in every root that gives it, the page `/signed-in/`, and
`platform.profile` with what needs it.
