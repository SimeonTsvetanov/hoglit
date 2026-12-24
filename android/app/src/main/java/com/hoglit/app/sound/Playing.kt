package com.hoglit.app.sound

import android.graphics.Bitmap

/** What plays, as the page has told it last. */
data class Playing(
    /** The large line: the chapter, or the book when it has none. */
    val title: String = "",
    val author: String = "",
    val book: String = "",
    val cover: Bitmap? = null,
    val isPlaying: Boolean = false,
    /** The length of what is shown. */
    val seconds: Double = 0.0,
    val position: Double = 0.0,
    val speed: Float = 1f,
)

/** The buttons outside of the app. The page knows them by [command], the names in `packages/platform/src/media/port.ts`. */
enum class Button(val command: String) {
    PLAY("play"),
    PAUSE("pause"),
    BACK("goBack"),
    FORWARD("goForward"),
    PREVIOUS("previousChapter"),
    NEXT("nextChapter"),
    PLACE("goTo"),
}

/**
 * Where the page and the service meet: Android makes the service, so neither can hand the other to anyone. Only used on the main
 * thread.
 */
object Stage {
    /** `null` while nothing plays. The service ends itself then. */
    var playing: Playing? = null
        set(value) {
            field = value
            service?.show()
        }

    /** The service, while it runs. */
    var service: SoundService? = null

    /** Takes what is pressed to the page. [Button.PLACE] comes with the seconds. */
    var press: (button: Button, seconds: Double?) -> Unit = { _, _ -> }
}
