package com.hoglit.app.trial

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.FrameMetrics
import android.view.Gravity
import android.view.Window
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.TextView
import com.hoglit.app.screen.ScreenRate
import java.util.Locale

/**
 * Writes over the app how fast it really moves on this phone. It tells the two reasons apart that look the same to the eye: a screen
 * that the phone keeps slow, and pictures that take too long to draw.
 *
 * Each row is one second in which something moved: how many pictures a second the screen showed, how many of them were ours, and how
 * long the slowest of ours took. Seconds in which nothing moves are left out, so that the rows stay while one takes a screenshot.
 */
class FrameMeter(private val activity: Activity) : Window.OnFrameMetricsAvailableListener {
    private val clock = Handler(Looper.getMainLooper())
    private val rows = ArrayDeque<String>()
    private var drawn = 0
    private var slowest = 0L

    // It takes no taps: they go to the pages below it.
    private val sheet = TextView(activity).apply {
        setBackgroundColor(Color.argb(200, 0, 0, 0))
        setTextColor(Color.WHITE)
        typeface = Typeface.MONOSPACE
        textSize = 11f
        setPadding(24, 16, 24, 16)
    }

    /** Measures until the app is closed. */
    fun begin() {
        val place = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER_VERTICAL or Gravity.START,
        )
        activity.addContentView(sheet, place)
        activity.window.addOnFrameMetricsAvailableListener(this, clock)
        clock.postDelayed(::writeSecond, SECOND_MS)
        write()
    }

    override fun onFrameMetricsAvailable(window: Window, metrics: FrameMetrics, lost: Int) {
        drawn += 1 + lost
        slowest = maxOf(slowest, metrics.getMetric(FrameMetrics.TOTAL_DURATION))
    }

    private fun writeSecond() {
        if (activity.isDestroyed) return
        if (drawn >= MOVING) {
            rows.addFirst(String.format(Locale.ROOT, "%4.0f %5d %6.0f ms", screen().refreshRate, drawn, slowest / NANOS_IN_MS))
            if (rows.size > ROWS) rows.removeLast()
            write()
        }
        drawn = 0
        slowest = 0
        clock.postDelayed(::writeSecond, SECOND_MS)
    }

    @SuppressLint("SetTextI18n") // numbers for whoever builds the app, in no language of a reader
    private fun write() {
        val rates = screen().supportedModes.map { it.refreshRate.toInt() }.distinct().sorted().joinToString("/")
        val asked = activity.window.attributes
        val pages = WebView.getCurrentWebViewPackage()?.versionName ?: "?"
        val head = listOf(
            "${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE}",
            "WebView $pages",
            "can $rates, fastest ${ScreenRate.fastestOf(screen()).refreshRate.toInt()}",
            "asked ${asked.preferredRefreshRate.toInt()}, mode ${asked.preferredDisplayModeId}",
            "  Hz drawn slowest",
        )
        sheet.text = (head + rows).joinToString("\n")
    }

    @Suppress("DEPRECATION") // the newer way begins with Android 11
    private fun screen() = activity.windowManager.defaultDisplay

    private companion object {
        const val SECOND_MS = 1000L
        const val NANOS_IN_MS = 1_000_000.0

        /** Fewer pictures in a second are no movement: a clock, a blink, or this sheet itself. */
        const val MOVING = 15

        const val ROWS = 12
    }
}
