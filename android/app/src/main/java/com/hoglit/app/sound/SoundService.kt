package com.hoglit.app.sound

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
import android.media.AudioManager
import android.media.session.MediaSession
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Tells Android that a book is being listened to. So Android lets the app play on with the screen off, and shows what plays on
 * the lock screen, in the notifications, on a headset, on a watch and in a car.
 *
 * It lives from the first sound until the player is closed, also while the sound pauses: a service that has left cannot come back
 * without the app in front, and Play on the lock screen would do nothing.
 */
class SoundService : Service() {
    private lateinit var session: MediaSession
    private lateinit var notice: SoundNotice
    private lateinit var wakeLock: PowerManager.WakeLock

    /** The headset was pulled out: nobody wants the book on the loudspeaker then. */
    private val headsetGone = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) = Stage.press(Button.PAUSE, null)
    }

    override fun onCreate() {
        super.onCreate()
        session = MediaSession(this, "Hoglit").apply {
            setCallback(PressedButtons)
            isActive = true
        }
        notice = SoundNotice(this, session)
        wakeLock = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "hoglit:sound")
        ContextCompat.registerReceiver(
            this,
            headsetGone,
            IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY),
            ContextCompat.RECEIVER_NOT_EXPORTED,
        )
        Stage.service = this
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        putInFront(Stage.playing ?: Playing()) // Android wants it after every start, also when the player was closed meanwhile
        intent?.action?.let { name -> Button.entries.find { it.name == name }?.let { Stage.press(it, null) } }
        show()
        return START_NOT_STICKY // without the page there is nothing to play
    }

    /** Shows what [Stage] says now, or leaves when nothing plays any more. */
    fun show() {
        val playing = Stage.playing
        if (playing == null) {
            stopSelf()
            return
        }
        keepAwake(playing.isPlaying)
        notice.tell(playing)
        putInFront(playing)
    }

    /** Shows the notification, or a new one in its place. As long as it is there, Android lets the app play. */
    private fun putInFront(playing: Playing) {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0
        ServiceCompat.startForeground(this, NOTICE_ID, notice.write(playing), type)
    }

    /** The processor would sleep between two pieces of a recording, and the next one would not come. */
    private fun keepAwake(isPlaying: Boolean) {
        if (isPlaying && !wakeLock.isHeld) wakeLock.acquire(LONGEST_LISTENING_MS)
        if (!isPlaying && wakeLock.isHeld) wakeLock.release()
    }

    /** The app was swiped away, and the page is gone with it. */
    override fun onTaskRemoved(rootIntent: Intent?) = stopSelf()

    override fun onDestroy() {
        Stage.service = null
        unregisterReceiver(headsetGone)
        keepAwake(false)
        session.release()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private companion object {
        const val NOTICE_ID = 1

        /** The lock ends by itself, should the app ever forget it. Every Play begins it anew. */
        const val LONGEST_LISTENING_MS = 12 * 60 * 60 * 1000L
    }
}

/** What a headset, a watch, a car or the lock screen has pressed. */
private object PressedButtons : MediaSession.Callback() {
    override fun onPlay() = Stage.press(Button.PLAY, null)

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
