package com.hoglit.app.widget

import android.util.Base64
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException

/**
 * The native half of `app/src/android-widget.ts`: takes what the widget shows from the page, with every word and picture finished, and
 * keeps it for the days on which nobody opens the app.
 */
@CapacitorPlugin(name = "Widget")
class WidgetPlugin : Plugin() {
    /** The names of the pictures that are here already, so that the page draws only new ones. */
    @PluginMethod
    fun known(call: PluginCall) =
        call.resolve(JSObject().put("pictures", JSArray(WidgetNote(context).knownPictures())))

    @PluginMethod
    fun show(call: PluginCall) {
        val view = call.getString("view") ?: return call.reject("Nothing to show")
        val pictures = call.getObject("pictures") ?: JSObject()
        val drawn = pictures.keys().asSequence().associateWith { Base64.decode(pictures.getString(it), Base64.DEFAULT) }
        try {
            WidgetNote(context).keep(view, drawn)
        } catch (full: IOException) {
            return call.reject("The widget keeps what it shows", full)
        }
        HedgehogWidget.drawAll(context)
        call.resolve()
    }
}
