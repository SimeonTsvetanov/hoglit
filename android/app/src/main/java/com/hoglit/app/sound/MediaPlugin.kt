package com.hoglit.app.sound

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import android.util.Log
import android.webkit.WebView
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.listenToPage
import kotlin.math.max

/**
 * The native half of `packages/platform/src/media/android.ts`, which is the only one that calls it. The sound itself is played by
 * the page.
 */
@CapacitorPlugin(name = "Media")
class MediaPlugin : Plugin() {
    /** The open call of `begin`: every button that is pressed is one more answer to it. */
    private var listener: PluginCall? = null

    override fun load() {
        listenToPage(
            object : WebViewListener() {
                /** The page was loaded anew, and what played in the old one is silent. */
                override fun onPageStarted(webView: WebView) = stop()
            },
        )
    }

    /** Something new plays. The call stays open until `end`. */
    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun begin(call: PluginCall) = onMainThread {
        call.setKeepAlive(true)
        listener?.release(bridge)
        listener = call
        Stage.press = { button, seconds ->
            listener?.resolve(JSObject().put("command", button.command).put("seconds", seconds))
        }
        Stage.playing = Playing()
    }

    @PluginMethod
    fun show(call: PluginCall) {
        // Not on the main thread: a cover takes a moment.
        val cover = call.getString("cover")?.let { decodeSmall(Base64.decode(it, Base64.DEFAULT)) }
        onMainThread {
            Stage.playing = Stage.playing?.copy(
                title = call.getString("title").orEmpty(),
                author = call.getString("author").orEmpty(),
                book = call.getString("book").orEmpty(),
                cover = cover,
            )
            call.resolve()
        }
    }

    /**
     * Makes the picture as small as a lock screen needs it, while it is read. A book chooses its cover, and one of a few
     * thousand bytes can have so many points that the app would end here.
     */
    private fun decodeSmall(picture: ByteArray): Bitmap? {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(picture, 0, picture.size, options)
        options.inJustDecodeBounds = false
        options.inSampleSize = max(1, max(options.outWidth, options.outHeight) / COVER_POINTS)
        return BitmapFactory.decodeByteArray(picture, 0, picture.size, options)
    }

    @PluginMethod
    fun tell(call: PluginCall) = onMainThread {
        Stage.playing = Stage.playing?.copy(
            isPlaying = call.getBoolean("isPlaying", false) == true,
            seconds = call.getDouble("seconds") ?: 0.0,
            position = call.getDouble("position") ?: 0.0,
            speed = call.getDouble("speed")?.toFloat() ?: 1f,
        )
        if (Stage.playing?.isPlaying == true && Stage.service == null) startService()
        call.resolve()
    }

    @PluginMethod
    fun end(call: PluginCall) = onMainThread {
        stop()
        call.resolve()
    }

    /** The page is gone, and the sound with it. */
    override fun handleOnDestroy() = stop()

    private fun stop() {
        listener?.release(bridge)
        listener = null
        Stage.press = { _, _ -> }
        Stage.playing = null
    }

    private fun startService() {
        try {
            ContextCompat.startForegroundService(context, Intent(context, SoundService::class.java))
        } catch (refused: IllegalStateException) {
            // Android lets nothing start while the app is not in front. The sound plays all the same until Android stops the app.
            Log.w("Hoglit", "The sound is not shown on the lock screen", refused)
        }
    }

    private fun onMainThread(act: () -> Unit) = bridge.executeOnMainThread(act)

    private companion object {
        /** The longer side of a cover on the lock screen, and at most twice that: a picture is only made smaller by halves. */
        const val COVER_POINTS = 512
    }
}
