# platform.voice

## What it is for
The voices that are on the device, which read a text aloud, and six of our own, which the Android app brings and a reader in a browser can fetch. Only those that speak without
a server are named: any other would send the book to somebody, and this app sends nothing to anyone.

## Its door
`@app/platform/voice`: `voicePort` and `VoicePort`, with `voices`, `begin` and, where the device lets an app do it, `openSettings`. `begin` takes what is heard back (`VoiceHears`) and
returns a `Speaker` (`say`, `hush`, `end`); `Voice`, `SpokenPiece`; the manifest `platformVoice`. `more` (`MoreVoices`) are voices that can be fetched
first (`VoicesOnTheirWay`); `VoiceFile`, `KeptFiles` and `addressOfFile` tell of their files.
The bodies: `createWebVoice` with `BrowserSpeech` from `./voice/web`, `createAndroidVoice` with `VoiceBridge` from
`./voice/android`; `createLateVoice` from `./voice/late` loads one of them when the voices are asked for.
`joinVoices` from `./voice/joined` puts our own voices (`OwnVoices`) beside such a body, `keepFiles` (`FileTools`) from `./voice/kept-files` keeps their files; `readAppFiles` from `./voice/app-files` opens those that are in the app. The kit, for tests: `VOICE_KIT`, `VoiceBench`, `BENCH_VOICES` from `./voice/kit`.

## Hears and sends
Nothing. What the voice does comes back through `VoiceHears`, because only the one who lets it speak may act on it.

## Data it owns
In a browser the files of our own voices, in a store of their own: no record names them, no backup has them, and they can be fetched again.
Which voice the reader wants is kept by `feature.readaloud`.

## Switches
None. A device without a voice names none, and every piece fails there.

## How to extend it
**A new body,** such as that of an iPhone or of a cloud voice: copy the shape of `android.ts` and return a `VoicePort`. Add its
entry `./voice/<body>` to `package.json`, and name it in a composition root only. Its test runs the kit on a bench.

**The Android half** is `android/app/src/main/java/com/hoglit/app/voice`: `VoicePlugin.kt` answers the page, `PhoneSpeech.kt` holds the
speech of the phone, `VoiceSettings.kt` opens the list where a voice is added, `SoundFocus.kt` lets music and calls take turns with the voice.

## How to remove it
Delete this folder, the folder in Kotlin with its line in `MainActivity.kt` and `<queries>` in the Android manifest, its eight doors
`./voice` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, the field `voice` in `app/src/start-app.ts` and in
every root that gives it, and `engine.speech` with what needs it.
