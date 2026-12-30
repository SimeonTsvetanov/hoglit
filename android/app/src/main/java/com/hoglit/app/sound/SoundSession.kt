package com.hoglit.app.sound

import android.content.Context
import android.media.session.MediaSession
import android.media.session.PlaybackState

/**
 * The one session of the app: what the lock screen, a headset and a car press comes in here. It is made when somebody needs it first,
 * the sound or a car, and lives as long as the app, because the two come and go in any order.
 */
object SoundSession {
    private var made: MediaSession? = null

    /** What can be asked for while nothing plays. */
    private const val ACTIONS =
        PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PLAY_FROM_MEDIA_ID or PlaybackState.ACTION_PLAY_FROM_SEARCH

    fun of(context: Context): MediaSession =
        made ?: MediaSession(context.applicationContext, "Hoglit").apply { setCallback(PressedButtons) }.also { made = it }

    /** Nothing plays, and a book can be chosen. */
    fun rest() {
        made?.setMetadata(null)
        made?.setPlaybackState(stateOf(PlaybackState.STATE_NONE).build())
    }

    /** Says why what was asked for does not play. A car shows the sentence. */
    fun complain(sentence: String) {
        made?.setPlaybackState(stateOf(PlaybackState.STATE_ERROR).setErrorMessage(sentence).build())
    }

    private fun stateOf(state: Int) = PlaybackState.Builder().setActions(ACTIONS).setState(state, 0, 0f)
}
