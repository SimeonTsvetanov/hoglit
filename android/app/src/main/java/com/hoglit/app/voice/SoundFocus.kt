package com.hoglit.app.voice

import android.content.Context
import android.media.AudioFocusRequest
import android.media.AudioManager

/**
 * The right to be heard, which one app after the other has: music stops for the voice, and the voice for a call. The page asks
 * for its own sounds by itself, but the voice speaks from another app.
 */
class SoundFocus(context: Context, private val onLost: () -> Unit) {
    private val sounds = context.getSystemService(AudioManager::class.java)
    private var hasIt = false

    private val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
        .setAudioAttributes(PhoneSpeech.SPEECH_SOUND)
        .setOnAudioFocusChangeListener { change ->
            // Under a short sound, such as that of a message, the voice goes on.
            if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) lose()
        }
        .build()

    /** Asks for it. Returns false during a call. */
    fun take(): Boolean {
        if (hasIt) return true
        hasIt = sounds.requestAudioFocus(request) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        if (hasIt) OwnSilence.play()
        return hasIt
    }

    fun giveBack() {
        if (hasIt) sounds.abandonAudioFocusRequest(request)
        hasIt = false
    }

    private fun lose() {
        giveBack() // so that the voice does not begin by itself after a call: the listener presses Play
        onLost()
    }
}
