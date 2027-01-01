package com.hoglit.app.reminder

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import com.hoglit.app.MainActivity
import com.hoglit.app.R
import com.hoglit.app.sound.Stage
import com.hoglit.app.start.ReturnPlugin
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * Shows the reminder to read when its moment has come, and lets Android wake it for the next one.
 *
 * It only shows what the page has planned (ReminderPlan.kt). Android may wake it some minutes late, so that the phone can sleep: a
 * reminder to read needs no exact minute, and the right to one would have to be asked for.
 */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == DUE && !isInUse()) ReminderPlan(context).dueAt(LocalDateTime.now())?.let { show(context, it) }
        wakeForNext(context) // also after a new start of the phone, a new version of the app and another clock
    }

    /** Whoever reads or listens just now needs no reminder. */
    private fun isInUse() = MainActivity.isInFront || Stage.playing?.isPlaying == true

    companion object {
        private const val DUE = "com.hoglit.app.REMINDER_DUE"

        /** Android keeps what a reader has set for this name: never change it. */
        private const val CHANNEL = "reminder"

        /** There is one at most: a new one takes the place of yesterday's. */
        private const val ONLY_ONE = 2

        fun wakeForNext(context: Context) {
            val clock = context.getSystemService(AlarmManager::class.java)
            val wake = PendingIntent.getBroadcast(
                context,
                0,
                Intent(context, ReminderReceiver::class.java).setAction(DUE),
                PendingIntent.FLAG_IMMUTABLE,
            )
            val next = ReminderPlan(context).nextAfter(LocalDateTime.now()) ?: return clock.cancel(wake)
            val at = next.at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            clock.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake)
        }

        /** Takes the one away that the reader still sees: they are in the app. */
        fun takeAway(context: Context) = noticesOf(context).cancel(ONLY_ONE)

        /** Without leave of the reader Android shows nothing, and says nothing either. */
        private fun show(context: Context, reminder: Reminder) {
            val channel = NotificationChannel(
                CHANNEL,
                context.getString(R.string.reminder_channel),
                NotificationManager.IMPORTANCE_DEFAULT,
            )
            channel.description = context.getString(R.string.reminder_about)
            noticesOf(context).createNotificationChannel(channel)
            val notice = Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.sign)
                .setLargeIcon(BitmapFactory.decodeResource(context.resources, R.drawable.widget_hedgehog))
                .setContentTitle(reminder.title)
                .setContentText(reminder.text)
                .setStyle(Notification.BigTextStyle().bigText(reminder.text)) // all of it, also when it is longer than a line
                .setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(openBook(context))
                .setAutoCancel(true)
                .build()
            noticesOf(context).notify(ONLY_ONE, notice)
        }

        /** As the button of the widget: the page knows which book that is, and begins with the shelf when there is none. */
        private fun openBook(context: Context): PendingIntent =
            PendingIntent.getActivity(
                context,
                0,
                Intent(context, MainActivity::class.java)
                    .setAction(ReturnPlugin.GO_ON)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE,
            )

        private fun noticesOf(context: Context) = context.getSystemService(NotificationManager::class.java)
    }
}
