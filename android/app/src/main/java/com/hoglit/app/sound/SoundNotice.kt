package com.hoglit.app.sound

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.SystemClock
import com.hoglit.app.MainActivity
import com.hoglit.app.R

/** Writes what plays down as Android wants it: for the session and for the notification that belongs to it. */
class SoundNotice(private val context: Context, private val session: MediaSession) {
    init {
        val channel = NotificationChannel(
            CHANNEL,
            context.getString(R.string.sound_channel),
            NotificationManager.IMPORTANCE_LOW, // it is seen and never heard
        )
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    /** Tells the session. Android counts the seconds on by itself. */
    fun tell(playing: Playing) {
        session.setMetadata(
            MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, playing.title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, playing.author)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, playing.book)
                .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, playing.cover)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, inMilliseconds(playing.seconds))
                .build(),
        )
        val state = if (playing.isPlaying) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED
        val speed = if (playing.isPlaying) playing.speed else 0f
        session.setPlaybackState(
            PlaybackState.Builder()
                .setActions(ACTIONS)
                // The two places beside Play, since Android 13. The chapters are left to headsets and cars.
                .addCustomAction(Button.BACK.name, context.getString(R.string.sound_back), R.drawable.sound_back)
                .addCustomAction(Button.FORWARD.name, context.getString(R.string.sound_forward), R.drawable.sound_forward)
                .setState(state, inMilliseconds(playing.position), speed, SystemClock.elapsedRealtime())
                .build(),
        )
    }

    /** Writes the notification. Its buttons are those of phones before Android 13; later ones ask the session. */
    fun write(playing: Playing): Notification {
        val playOrPause = if (playing.isPlaying) {
            action(Button.PAUSE, R.string.sound_pause, android.R.drawable.ic_media_pause)
        } else {
            action(Button.PLAY, R.string.sound_play, android.R.drawable.ic_media_play)
        }
        return Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.sign)
            .setContentTitle(playing.title)
            .setContentText(playing.author)
            .setLargeIcon(playing.cover)
            .setContentIntent(openApp())
            .setVisibility(Notification.VISIBILITY_PUBLIC) // on the lock screen too
            .setOngoing(playing.isPlaying)
            .addAction(action(Button.BACK, R.string.sound_back, R.drawable.sound_back))
            .addAction(playOrPause)
            .addAction(action(Button.FORWARD, R.string.sound_forward, R.drawable.sound_forward))
            .setStyle(
                Notification.MediaStyle()
                    .setMediaSession(session.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2),
            )
            .build()
    }

    private fun action(button: Button, label: Int, picture: Int): Notification.Action {
        val pressed = Intent(context, SoundService::class.java).setAction(button.name)
        val intent = PendingIntent.getService(context, button.ordinal, pressed, PendingIntent.FLAG_IMMUTABLE)
        return Notification.Action.Builder(Icon.createWithResource(context, picture), context.getString(label), intent).build()
    }

    private fun openApp(): PendingIntent =
        PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)

    private fun inMilliseconds(seconds: Double): Long = (seconds * 1000).toLong()

    private companion object {
        /** Android keeps what a reader has set for this name: never change it. */
        const val CHANNEL = "sound"
        const val ACTIONS =
            PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or
                PlaybackState.ACTION_REWIND or PlaybackState.ACTION_FAST_FORWARD or
                PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_SKIP_TO_NEXT or
                PlaybackState.ACTION_SEEK_TO or PlaybackState.ACTION_STOP or
                PlaybackState.ACTION_PLAY_FROM_MEDIA_ID or PlaybackState.ACTION_PLAY_FROM_SEARCH
    }
}
