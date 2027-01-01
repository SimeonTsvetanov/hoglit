# The Android app

A thin shell around the same pages as the web app. [Capacitor](https://capacitorjs.com) shows them in the web view of Android,
from files that lie in the app. Nothing of what the app does is decided here.

## Build it

It needs the Android SDK and Java 21. Without an SDK let GitHub do it: Actions, "Android", "Run workflow".

```bash
pnpm install
pnpm voices:bring                  # our own voices, which are a part of the app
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
- `app/src/main/java/com/hoglit/app/sound/`: lets a book play on with the screen off, and shows it on the lock screen. The page
  plays the sound itself; [its half](../packages/platform/src/media/android.ts) says what plays and hears what is pressed.
- `car/` beside it: the recordings in a car with Android Auto. The page says which there are and plays what is chosen
  ([its half](../app/src/android-car.ts)), so without a page the car asks to open the app. `sound/SoundSession.kt` is the one session of both.
  To try it with an app that is not from the store: Android Auto, its settings, tap "Version" ten times, developer settings, "Unknown sources".
- `identity/` beside it: asks which Google account of the phone signs in; [its half](../packages/platform/src/identity/android.ts).
- `net/BringPlugin.kt`: brings a free book, also from Project Gutenberg, which lets no page read its files. It asks three libraries and
  nobody else; [its half](../packages/platform/src/net/android.ts).
- `copy/` beside it: a second copy of all records in a small database of the app, because Android may empty the web view when the phone
  runs out of space. When the page finds its own database empty, it takes them back; [its half](../packages/platform/src/storage/phone-copy.ts).
- `start/ReturnPlugin.kt`: starts the page anew when its process has ended, with the screens that were open, and so after Android has
  ended the app in the background for up to half an hour; [its half](../app/src/android-return.ts).
- `reminder/` beside it: the one notification of the app, once a day. [Its half](../packages/platform/src/reminder/android.ts) gives it the days
  ahead with finished words; Android wakes it, and it asks nobody anything but whether the reader allows it.
- `widget/` beside it: the hedgehog on the home screen of the phone. The page writes down what to show for today and the days ahead
  ([its half](../app/src/android-widget.ts)), and the widget draws the note of the day without starting the app. Its button starts
  the app with the book to continue. `app/src/debug/` shows it in every size, for the emulator only.
- `PageListener.kt`: the way for a plugin to hear what becomes of the page. Never `bridge.addWebViewListener` in `load`: Capacitor
  throws that list away.
- `files/`, `keys/`, `bars/` and `start/` beside it: a book that another app shares or opens, the folder that the reader has chosen for
  books, the volume keys, the colour behind the clock, and the start. The same division of work, with
  [files](../packages/platform/src/files/android-handed-over.ts), [folder](../packages/platform/src/files/android-folder.ts),
  [keys](../packages/platform/src/keys/android.ts), [bars](../app/src/android-bars.ts) and [start](../app/src/android-start.ts).
- `screen/` beside it: asks the phone for the full speed of its screen, whenever the app comes to the front.
- `app/src/trial/`: only in the trial. A hold on its icon offers "Measure": for each second with movement a row with the rate of the
  screen, how many pictures were ours and how long the slowest took. A low first number is the phone, a lower second one is us.
- `app/src/main/res/values-v31/start.xml`: what Android shows until the page is there, the rolled-up hedgehog. `pnpm icons:write` draws it anew.
- `app/build.gradle.kts`: the builds, the versions and the step that packs the pages.
- `app/gradle.lockfile`: every library in the app with its version, for the page "Licences"
  ([android-libraries.ts](../app/build/android-libraries.ts)). After a change of the libraries the build stops until
  `./gradlew :app:dependencies --write-locks` has written it anew; without an SDK, `ANDROID_HOME` may be an empty folder. When a library
  of Google changed, `pnpm android:notices` fetches the notices that it has to show, `licences/google-libraries.txt`.
- `app/src/main/AndroidManifest.xml`: what Android has to know. The app may use the internet, for the profile
  and for a free book that the reader takes: the policy of its pages lets them talk to our own server and to archive.org only. The reader is asked for nothing.
- `try-on-emulator.sh`: starts an emulator and runs `tests/e2e/android`.

## Not there yet

- The web view answers "no" when the app asks it to promise that it keeps the books (`navigator.storage.persist()`, on the
  emulator with Android 16, 2026-12-25). When the phone runs out of space it may delete them. Books in the folder of the reader
  are safe from that, and so is what was read (`copy/`); a book that was copied into the app has to be added again then.
- A recording of several files is still copied into the app, also when it lies in the folder of the reader: the player wants
  one file, and joins them.
