package com.hoglit.app.start

import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.util.Log
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.listenToPage

/**
 * The native half of `app/src/android-return.ts`: brings the reader back to the open book when the page has ended without him.
 *
 * It also hears the button "Continue" of the widget, and lets the page open the book: only the page knows which one that is.
 *
 * Android draws the page in a process of its own and may end it: a book can fill its memory, or the phone needs the space. Without an
 * answer to that the whole app ends too. It may also end the app itself in the background, and starts it anew from what was kept here.
 */
@CapacitorPlugin(name = "Return")
class ReturnPlugin : Plugin() {
    /** The open screens as the page writes them. Null: it begins with the first one. */
    private var screens: String? = null

    /** Whether the reader has asked for the book, and the page has not heard it yet. */
    private var isAsked = false

    /** The open call of `whenAsked`: each tap on the button is one more answer to it. */
    private var listener: PluginCall? = null

    override fun load() {
        isAsked = activity.intent?.action == GO_ON
        val kept = activity.savedStateRegistry
        screens = kept.consumeRestoredStateForKey(KEY)?.let(::readInTime)
        kept.registerSavedStateProvider(KEY) {
            Bundle().apply {
                putString(SCREENS, screens)
                putLong(AT, System.currentTimeMillis())
            }
        }
        listenToPage(
            object : WebViewListener() {
                override fun onRenderProcessGone(webView: WebView, detail: RenderProcessGoneDetail): Boolean {
                    beginAnew(detail.didCrash())
                    return true
                }
            },
        )
    }

    /** What was open. */
    @PluginMethod
    fun last(call: PluginCall) {
        call.resolve(JSObject().put("screens", screens).put("isAsked", isAsked))
        isAsked = false
    }

    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun whenAsked(call: PluginCall) = bridge.executeOnMainThread {
        call.setKeepAlive(true)
        listener?.release(bridge)
        listener = call
        if (isAsked) tell()
    }

    override fun handleOnNewIntent(intent: Intent) {
        if (intent.action == GO_ON) tell()
    }

    private fun tell() {
        isAsked = listener == null // the page is still starting, and asks by itself
        listener?.resolve()
    }

    /** Another screen is open now, or one less. */
    @PluginMethod
    fun keep(call: PluginCall) {
        screens = call.getString("screens")
        call.resolve()
    }

    private fun beginAnew(didCrash: Boolean) {
        val now = SystemClock.elapsedRealtime()
        // Twice in a row: what was open may be the reason, and to open it a third time would never end.
        if (endedAt != 0L && now - endedAt < IN_A_ROW_MS) screens = null
        endedAt = now
        Log.w("Hoglit", "The page has ended (crash: $didCrash), and begins anew")
        activity.recreate()
    }

    /** After a longer pause the app begins as always, with the shelf and the hedgehog. */
    private fun readInTime(kept: Bundle): String? =
        kept.getString(SCREENS).takeIf { System.currentTimeMillis() - kept.getLong(AT) in 0..PAUSE_MS }

    companion object {
        /** What the button of the widget asks the app for. */
        const val GO_ON = "com.hoglit.app.GO_ON"

        private const val KEY = "com.hoglit.app.screens"
        private const val SCREENS = "screens"
        private const val AT = "at"
        private const val IN_A_ROW_MS = 60_000L
        private const val PAUSE_MS = 30 * 60_000L

        /** When the last page has ended, for as long as the app runs. */
        private var endedAt = 0L
    }
}
