package com.hoglit.app.voice

import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import android.util.Log

/**
 * Half a second of silence from our own app. Android gives the buttons of a headset to the app that was heard last, and the voice
 * comes from the app that gives the speech. Without a sound of our own a listener could not stop the voice from the headset.
 */
object OwnSilence {
    private const val POINTS_A_SECOND = 8000
    private const val LENGTH_MS = 500L

    fun play() {
        val silence = ShortArray((POINTS_A_SECOND * LENGTH_MS / 1000).toInt())
        try {
            val track = AudioTrack.Builder()
                .setAudioAttributes(PhoneSpeech.SPEECH_SOUND)
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setSampleRate(POINTS_A_SECOND)
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build(),
                )
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(silence.size * Short.SIZE_BYTES)
                .build()
            track.write(silence, 0, silence.size)
            track.play()
            Handler(Looper.getMainLooper()).postDelayed(track::release, LENGTH_MS * 2)
        } catch (refused: UnsupportedOperationException) {
            tell(refused)
        } catch (refused: IllegalStateException) {
            tell(refused)
        }
    }

    /** The voice speaks all the same, and the buttons on the screen work. */
    private fun tell(refused: RuntimeException) {
        Log.w("Hoglit", "The buttons of a headset may go to another app", refused)
    }
}
