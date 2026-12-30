package com.hoglit.app.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import com.hoglit.app.MainActivity
import com.hoglit.app.R
import com.hoglit.app.start.ReturnPlugin
import java.time.LocalDate
import java.time.ZoneId

/**
 * The hedgehog on the home screen: how it is, how much is read today, and a button that goes on with the book.
 *
 * It only shows what the page has written for each day (WidgetNote.kt). Android wakes it once a day, soon after midnight and without
 * waking the phone, and whenever the page has something new.
 */
class HedgehogWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action in ANOTHER_DAY) drawAll(context)
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = drawAll(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
        drawAll(context)

    override fun onDisabled(context: Context) = clockOf(context).cancel(nextDay(context))

    companion object {
        private const val NEW_DAY = "com.hoglit.app.NEW_DAY"
        private val ANOTHER_DAY = setOf(NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED)

        /** From this width on, in dp, there is room for words beside the boat. */
        private const val WIDE = 245f

        /** From this width on the boat has its full size. In a narrower widget it makes room for the words, since Android 12. */
        private const val ROOMY = 320f
        private const val SMALL_BOAT = 118f
        private const val BOAT = 146f

        /** From this height on there is room for the name and the level, when the reader has letters of the usual size. */
        private const val HIGH = 150f
        private const val LOWEST = 100f

        /** Every widget has room for this one. */
        private val UNKNOWN = SizeF(1f, 1f)

        /** Draws every widget anew with what there is to show today. */
        fun drawAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return // a device without a home screen
            val ids = manager.getAppWidgetIds(ComponentName(context, HedgehogWidget::class.java))
            if (ids.isEmpty()) return
            val today = LocalDate.now()
            val day = WidgetNote(context).of(today)
            ids.forEach { manager.updateAppWidget(it, draw(context, day, manager.getAppWidgetOptions(it))) }
            val midnight = today.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
            clockOf(context).set(AlarmManager.RTC, midnight, nextDay(context))
        }

        /** @param options What the home screen has said of the place of this widget: how wide and how high it is. */
        internal fun draw(context: Context, day: WidgetDay?, options: Bundle): RemoteViews {
            val high = HIGH * context.resources.configuration.fontScale
            val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
            val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
                return if (width < ROOMY) drawSmall(context, day) else drawWide(context, day, isHigh = height >= high, isRoomy = true)
            }
            // Since Android 12 the home screen chooses by itself, also while the reader pulls at a corner.
            val sizes = listOf(WIDE to LOWEST, WIDE to high, ROOMY to LOWEST, ROOMY to high).associate { (wide, tall) ->
                SizeF(wide, tall) to drawWide(context, day, isHigh = tall == high, isRoomy = wide == ROOMY)
            }
            // A home screen that does not know its size, or still holds an old one, takes the smallest of all: that of HyperOS does so
            // after the reader has pulled at the widget. So the smallest is the one that fits what it has said.
            if (width < WIDE) return RemoteViews(sizes + (UNKNOWN to drawSmall(context, day)))
            val fitting = drawWide(context, day, isHigh = height >= high, isRoomy = width >= ROOMY)
            return RemoteViews(sizes + (UNKNOWN to fitting))
        }

        private fun drawSmall(context: Context, day: WidgetDay?) =
            RemoteViews(context.packageName, R.layout.widget_small).apply {
                showDay(context, day)
                if (day != null) setTextViewText(R.id.widget_amount, day.amount)
            }

        private fun drawWide(context: Context, day: WidgetDay?, isHigh: Boolean, isRoomy: Boolean) =
            RemoteViews(context.packageName, R.layout.widget_wide).apply {
                showDay(context, day)
                setViewVisibility(R.id.widget_name, if (isHigh || day == null) View.VISIBLE else View.GONE)
                setViewVisibility(R.id.widget_level, if (isHigh && day != null) View.VISIBLE else View.GONE)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) giveBoatRoom(isRoomy)
                if (day != null) {
                    setTextViewText(R.id.widget_name, day.name)
                    setTextViewText(R.id.widget_level, day.level)
                    setTextViewText(R.id.widget_amount, if (isRoomy) day.today else day.amount)
                    setTextViewText(R.id.widget_go_on, day.goOn)
                }
                setOnClickPendingIntent(R.id.widget_go_on, open(context, ReturnPlugin.GO_ON))
            }

        /** Says it both ways: a home screen lays one size over the other, and what is not said stays as it was. */
        @RequiresApi(Build.VERSION_CODES.S)
        private fun RemoteViews.giveBoatRoom(isRoomy: Boolean) {
            val boat = if (isRoomy) BOAT else SMALL_BOAT
            val beside = if (isRoomy) BOAT + 10f else SMALL_BOAT + 6f
            setViewLayoutWidth(R.id.widget_picture, boat, TypedValue.COMPLEX_UNIT_DIP)
            setViewLayoutMargin(R.id.widget_words, RemoteViews.MARGIN_END, beside, TypedValue.COMPLEX_UNIT_DIP)
            setTextViewCompoundDrawablesRelative(R.id.widget_go_on, if (isRoomy) R.drawable.widget_play else 0, 0, 0, 0)
        }

        /** What both have. Before the app was open there is only the hedgehog. */
        private fun RemoteViews.showDay(context: Context, day: WidgetDay?) {
            val hasDay = if (day == null) View.GONE else View.VISIBLE
            setViewVisibility(R.id.widget_day, hasDay)
            setViewVisibility(R.id.widget_amount, hasDay)
            setOnClickPendingIntent(android.R.id.background, open(context, Intent.ACTION_MAIN))
            if (day == null) return
            setProgressBar(R.id.widget_bar, 100, day.percent, false)
            setContentDescription(android.R.id.background, "${day.name}, ${day.level}, ${day.today}")
            day.picture?.let { setImageViewBitmap(R.id.widget_picture, it) }
        }

        private fun open(context: Context, action: String): PendingIntent =
            PendingIntent.getActivity(
                context,
                0,
                Intent(context, MainActivity::class.java).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE,
            )

        private fun nextDay(context: Context): PendingIntent =
            PendingIntent.getBroadcast(
                context,
                0,
                Intent(context, HedgehogWidget::class.java).setAction(NEW_DAY),
                PendingIntent.FLAG_IMMUTABLE,
            )

        private fun clockOf(context: Context) = context.getSystemService(AlarmManager::class.java)
    }
}
