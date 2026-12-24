# The Android app

A thin shell around the same pages as the web app. [Capacitor](https://capacitorjs.com) shows them in the web view of Android,
from files that lie in the app. Nothing of what the app does is decided here.

## Build it

It needs the Android SDK and Java 21. Without an SDK let GitHub do it: Actions, "Android", "Run workflow".

```bash
pnpm install
pnpm -F @app/app build:android      # the pages, into android/dist
cd android && ./gradlew assembleTrial
```

| Build | Id | For |
|---|---|---|
| `debug` | `com.hoglit.app.debug` | the emulator; a computer may look into its pages |
| `trial` | `com.hoglit.app.trial` | trying it by hand before there is a store; otherwise the release |
| `release` | `com.hoglit.app` | the store. It is not signed here, and nobody has uploaded one |

The three can lie on one phone side by side, and each keeps its own books.

## Put the trial on a phone

On the phone open the repository, "Releases", "Hoglit for Android, trial", and tap `hoglit-trial.apk`. Android asks once
whether the browser may install apps. A newer file goes over the older one and the books stay. When Android refuses it
("App not installed"), GitHub has forgotten the key of the trial: remove the old one first, and its books go with it.

## The files

- `app/src/main/java/com/hoglit/app/MainActivity.kt`: the one window, the settings of Capacitor and the Back of the phone.
- `app/build.gradle.kts`: the builds, the versions and the step that packs the pages.
- `app/src/main/AndroidManifest.xml`: what Android has to know. The app asks for no permission, not even for the internet.
- `try-on-emulator.sh`: starts an emulator and runs `tests/e2e/android`.

## Not there yet

- Sound while the screen is off, and the buttons on the lock screen: the web view has neither
  ([docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) §8).
- Books from other apps, a folder that the reader chooses, and the volume keys: W1-53.
- The licence texts of the Android libraries, which the page "Licences" has to show before anyone else gets the app.
