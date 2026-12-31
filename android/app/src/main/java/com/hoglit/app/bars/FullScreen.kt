package com.hoglit.app.bars

import android.app.Activity
import android.content.Context
import android.view.View
import androidx.core.content.edit
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

/**
 * The whole screen for the app, without the clock above and the bar of gestures below. A swipe from an edge brings them for a moment.
 * It is on until the reader turns it off in Settings.
 */
class FullScreen(private val activity: Activity) {
    private val window = activity.window
    private val hideAgain = Runnable(::hideForSure)

    var isOn = placeOf(activity).getBoolean(KEY, true)
        private set

    /** Once for each window, when it has its content. */
    fun begin() {
        val content = activity.findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
            follow(view, insets)
            insets
        }
        hide()
    }

    /** Keeps the choice of the reader and does it at once. */
    fun turn(isOn: Boolean) {
        this.isOn = isOn
        placeOf(activity).edit { putBoolean(KEY, isOn) }
        if (isOn) hide() else WindowCompat.getInsetsController(window, window.decorView).show(BARS)
    }

    /** Also when the app has the screen again: some phones bring the bars back meanwhile. */
    fun hide() {
        if (!isOn) return
        val bars = WindowCompat.getInsetsController(window, window.decorView)
        // Not the "transient" ones, which go by themselves: with those the first Back or Home of a gesture only brings the bars, and
        // the reader has to swipe twice.
        bars.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
        bars.hide(BARS)
    }

    /**
     * For bars that are still in sight. Android does nothing when it was told to hide them before, and a phone can have brought them by
     * itself: then they have to be shown first. Not in [hide], which can come while they are on their way out.
     */
    private fun hideForSure() {
        if (isOn) WindowCompat.getInsetsController(window, window.decorView).show(BARS)
        hide()
    }

    /** The reader has swiped the bars into sight: they go again after a moment. The keyboard brings its own bar, which stays with it. */
    private fun follow(view: View, insets: WindowInsetsCompat) {
        view.removeCallbacks(hideAgain)
        if (isOn && areSeen(insets) && !insets.isVisible(WindowInsetsCompat.Type.ime())) view.postDelayed(hideAgain, SEEN_MS)
    }

    private companion object {
        const val KEY = "fullScreen"
        const val SEEN_MS = 3000L

        /** Not the bar with the title of a window, on a phone that shows its apps in windows: by that one it is moved and closed. */
        val BARS = WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars()

        fun areSeen(insets: WindowInsetsCompat?) =
            insets != null &&
                (insets.isVisible(WindowInsetsCompat.Type.statusBars()) || insets.isVisible(WindowInsetsCompat.Type.navigationBars()))

        fun placeOf(context: Context) = context.getSharedPreferences("bars", Context.MODE_PRIVATE)
    }
}
