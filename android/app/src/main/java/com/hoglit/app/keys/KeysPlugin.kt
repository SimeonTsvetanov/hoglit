package com.hoglit.app.keys

import android.view.KeyEvent
import android.webkit.WebView
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.listenToPage
import com.hoglit.app.sound.Stage

/** The native half of `packages/platform/src/keys/android.ts`: the volume keys, of which a page hears nothing. */
@CapacitorPlugin(name = "Keys")
class KeysPlugin : Plugin() {
    /** The open call of `listen`, while the page of a book is in front: every press is one more answer to it. */
    private var listener: PluginCall? = null

    override fun load() {
        listenToPage(
            object : WebViewListener() {
                /** The page was loaded anew, and nobody of the old one is left to give the keys back. */
                override fun onPageStarted(webView: WebView) = giveBack()
            },
        )
    }

    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun listen(call: PluginCall) = bridge.executeOnMainThread {
        call.setKeepAlive(true)
        giveBack()
        listener = call
    }

    @PluginMethod
    fun stop(call: PluginCall) = bridge.executeOnMainThread {
        giveBack()
        call.resolve()
    }

    /**
     * Takes a key that turns a page.
     *
     * @return Whether it was taken. Else it does what it always does; so do the volume keys while a book is being listened to.
     */
    fun take(event: KeyEvent): Boolean {
        val way = when (event.keyCode) {
            KeyEvent.KEYCODE_VOLUME_DOWN -> "forward"
            KeyEvent.KEYCODE_VOLUME_UP -> "back"
            else -> return false
        }
        val call = listener ?: return false
        if (Stage.playing?.isPlaying == true) return false
        val isPress = event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0 // held keys are pressed again and again
        if (isPress) call.resolve(JSObject().put("way", way))
        return true
    }

    private fun giveBack() {
        listener?.release(bridge)
        listener = null
    }
}
