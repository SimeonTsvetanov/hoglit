package com.hoglit.app.start

import android.app.Activity
import android.content.Context
import androidx.annotation.ColorRes
import androidx.annotation.StyleRes
import androidx.core.content.edit
import com.hoglit.app.R

/**
 * The look that the page had last. The page is the one that decides on it, and at the start it is not there yet: until then the window
 * and the signs on its bars go by this. Android keeps only the look of what it shows itself, and tells nobody.
 *
 * @property colour The colour of the bars, the same as in values-v31/start.xml.
 * @property window The same colour, as a theme.
 * @property behindSigns What Capacitor calls the style of the bars: how light it is behind the clock and the battery.
 */
enum class KeptLook(@param:ColorRes val colour: Int, @param:StyleRes val window: Int, val behindSigns: String) {
    GLASS(R.color.look_glass, R.style.Window_Glass, "LIGHT"),
    DUSK(R.color.look_dusk, R.style.Window_Dusk, "DARK"),
    ;

    /** Keeps this one for the next start. */
    fun keep(context: Context) = placeOf(context).edit { putString(KEY, name) }

    /**
     * Gives the window this colour, which is seen beside the page while that has not said its own yet (BarsPlugin.kt). The theme gets it
     * too: Capacitor paints the window anew from there whenever it changes the signs on the bars.
     */
    fun paint(activity: Activity) {
        activity.theme.applyStyle(window, true)
        activity.window.decorView.setBackgroundColor(activity.getColor(colour))
    }

    companion object {
        private const val KEY = "look"

        /** The one with this name on the page. */
        fun named(name: String?): KeptLook = if (name == "dusk") DUSK else GLASS

        /** The last one, or null for an app that was never open: that begins as the phone is, light or dark. */
        fun last(context: Context): KeptLook? {
            val name = placeOf(context).getString(KEY, null)
            return entries.find { it.name == name }
        }

        private fun placeOf(context: Context) = context.getSharedPreferences("start", Context.MODE_PRIVATE)
    }
}
