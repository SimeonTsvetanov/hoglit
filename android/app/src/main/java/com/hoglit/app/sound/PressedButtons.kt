package com.hoglit.app.sound

import android.media.session.MediaSession
import android.os.Bundle
import com.hoglit.app.car.CarDesk

/** What a headset, a watch, a car or the lock screen has pressed. */
internal object PressedButtons : MediaSession.Callback() {
    /** While nothing plays, a car means the last recording. */
    override fun onPlay() = if (Stage.playing == null) CarDesk.find("") else Stage.press(Button.PLAY, null)

    override fun onPlayFromMediaId(mediaId: String, extras: Bundle?) = CarDesk.play(mediaId)

    /** Somebody has said what they want to hear. */
    override fun onPlayFromSearch(query: String?, extras: Bundle?) = CarDesk.find(query.orEmpty())

    override fun onPause() = Stage.press(Button.PAUSE, null)

    override fun onStop() = Stage.press(Button.PAUSE, null)

    override fun onRewind() = Stage.press(Button.BACK, null)

    override fun onFastForward() = Stage.press(Button.FORWARD, null)

    override fun onSkipToPrevious() = Stage.press(Button.PREVIOUS, null)

    override fun onSkipToNext() = Stage.press(Button.NEXT, null)

    override fun onSeekTo(milliseconds: Long) = Stage.press(Button.PLACE, milliseconds / 1000.0)

    override fun onCustomAction(action: String, extras: Bundle?) {
        Button.entries.find { it.name == action }?.let { Stage.press(it, null) }
    }
}
