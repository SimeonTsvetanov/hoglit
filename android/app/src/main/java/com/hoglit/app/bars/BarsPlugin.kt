package com.hoglit.app.bars

import android.graphics.Color
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.MainActivity

/**
 * The native half of `app/src/android-bars.ts` and of `packages/platform/src/window/android.ts`. A web view before version 140 cannot tell the page how high the bars of the phone
 * are, so Capacitor keeps the page away from them, and what is seen there is the window behind it. This paints that.
 */
@CapacitorPlugin(name = "Bars")
class BarsPlugin : Plugin() {
    @PluginMethod
    fun paint(call: PluginCall) = bridge.executeOnMainThread {
        activity.window.decorView.setBackgroundColor(Color.parseColor(call.getString("colour")))
        fullScreen.hide() // a book has its own colour, and a phone may bring the bars back with a new one
        call.resolve()
    }

    @PluginMethod
    fun readFullScreen(call: PluginCall) = call.resolve(JSObject().put("isOn", fullScreen.isOn))

    @PluginMethod
    fun turnFullScreen(call: PluginCall) = bridge.executeOnMainThread {
        fullScreen.turn(call.getBoolean("isOn", true) == true)
        call.resolve()
    }

    private val fullScreen get() = (activity as MainActivity).fullScreen
}
