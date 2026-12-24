package com.hoglit.app.files

import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import androidx.core.content.IntentCompat
import com.getcapacitor.Bridge
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * The native half of `packages/platform/src/files/android.ts`: a book that another app shares or opens with ours. Only its name and
 * where it lies go to the page, which then reads it by itself.
 */
@CapacitorPlugin(name = "Files")
class FilesPlugin : Plugin() {
    /** The open call of `listen`: every delivery is one more answer to it. */
    private var listener: PluginCall? = null

    /** What has come before the page listened. */
    private val waiting = mutableListOf<JSObject>()

    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun listen(call: PluginCall) = bridge.executeOnMainThread {
        call.setKeepAlive(true)
        listener?.release(bridge)
        listener = call
        waiting.forEach(call::resolve)
        waiting.clear()
    }

    /** Android calls this at every start of the app too, with what it was started for. */
    override fun handleOnNewIntent(intent: Intent) {
        // Out of the list of recent apps Android repeats the last intent, and the book is on the shelf already.
        if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        val (way, places) = when (intent.action) {
            Intent.ACTION_VIEW -> "openWith" to listOfNotNull(intent.data)
            Intent.ACTION_SEND -> "shareIn" to
                listOfNotNull(IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java))
            Intent.ACTION_SEND_MULTIPLE -> "shareIn" to
                IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri::class.java).orEmpty()
            else -> return
        }
        // Not on the main thread: another app has to be asked for each name.
        execute {
            val files = JSArray(places.filter { it.scheme == "content" }.map(::describe))
            val delivery = JSObject().put("way", way).put("files", files)
            bridge.executeOnMainThread { listener?.resolve(delivery) ?: waiting.add(delivery) }
        }
    }

    private fun describe(place: Uri): JSObject =
        JSObject()
            .put("name", nameOf(place))
            // Capacitor answers this address of the page with the file.
            .put("address", Bridge.CAPACITOR_CONTENT_START + place.toString().removePrefix("content:/"))

    /** The name that the reader knows, or the end of the address when the other app does not tell it. */
    private fun nameOf(place: Uri): String {
        val told = try {
            context.contentResolver.query(place, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            }
        } catch (_: RuntimeException) {
            null // the code of the other app went wrong; its file may be good all the same
        }
        return told ?: place.lastPathSegment.orEmpty()
    }
}
