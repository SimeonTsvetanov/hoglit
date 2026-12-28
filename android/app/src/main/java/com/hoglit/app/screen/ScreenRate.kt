package com.hoglit.app.screen

import android.app.Activity
import android.hardware.display.DisplayManager
import android.os.Build
import android.view.Display
import android.view.View
import kotlin.math.abs

/**
 * Asks the phone for the most pictures a second that its screen can show, for as long as the app is in front.
 *
 * The screen of a modern phone has no fixed rate. It falls to 60 or lower when nothing asks for more, app by app, and rises again for
 * a game or a browser that the phone knows. So one question at the start is not enough, and least of all a question that is left out
 * because the screen happens to be fast at that moment, as it is right after a tap on the icon: the phone then hears nothing, and
 * slows down a moment later. This asks always, again whenever the app comes back, and again when the screen becomes another one (a
 * foldable that opens).
 *
 * The phone still decides. It may show fewer to save its battery, and does so by itself while nothing moves.
 */
class ScreenRate(private val activity: Activity) : DisplayManager.DisplayListener {
    private val displays = activity.getSystemService(DisplayManager::class.java)

    /** The app is in front from now on, with its `pages`. */
    fun begin(pages: View?) {
        displays.registerDisplayListener(this, null)
        ask()
        // From Android 15 on each part of a window is asked for itself, and one that says nothing gets about 60. It counts only
        // while the pages are drawn anew: a page that is being read lets the screen rest.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            pages?.requestedFrameRate = View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
        }
    }

    /** The app is no longer in front. */
    fun end() = displays.unregisterDisplayListener(this)

    override fun onDisplayChanged(displayId: Int) = ask()

    override fun onDisplayAdded(displayId: Int) = Unit

    override fun onDisplayRemoved(displayId: Int) = Unit

    private fun ask() {
        val screen = displays.getDisplay(Display.DEFAULT_DISPLAY) ?: return
        val fastest = fastestOf(screen)
        // A rate alone is what Android advises, and it leaves the size of the screen to the phone. Only where the screen has several
        // sizes could a rate belong to another one: there the whole mode is named, and Android then ignores the rate.
        val hasOneSize = screen.supportedModes.distinctBy { it.physicalWidth to it.physicalHeight }.size == 1
        val mode = if (hasOneSize) 0 else fastest.modeId
        val asked = activity.window.attributes
        // Every answer of the phone comes back here as a change of the screen: what is asked already is not asked again.
        if (asked.preferredDisplayModeId == mode && abs(asked.preferredRefreshRate - fastest.refreshRate) < SAME) return
        activity.window.attributes = asked.apply {
            preferredDisplayModeId = mode
            preferredRefreshRate = fastest.refreshRate
        }
    }

    companion object {
        /** Two rates that are nearer than this are one: phones say 120.00001. */
        private const val SAME = 0.5f

        /** The mode with the most pictures a second at the size that the screen has now. */
        fun fastestOf(screen: Display): Display.Mode {
            val now = screen.mode
            return screen.supportedModes
                .filter { it.physicalWidth == now.physicalWidth && it.physicalHeight == now.physicalHeight }
                .maxByOrNull { it.refreshRate } ?: now
        }
    }
}
