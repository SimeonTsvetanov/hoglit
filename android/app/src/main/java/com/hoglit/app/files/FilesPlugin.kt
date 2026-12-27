package com.hoglit.app.files

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import androidx.activity.result.ActivityResult
import androidx.core.content.IntentCompat
import com.getcapacitor.Bridge
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * The native half of `packages/platform/src/files/android.ts`: a book that another app shares or opens with ours, and the books
 * that the reader picks in the file window of the phone. Only the name of a file and where it lies go to the page, which then
 * reads it by itself.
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

    /**
     * The file window of the phone, for books. Each picked file comes with its size, and `stays` says whether the phone lets us
     * read it where it lies from now on, so that the app needs no copy of it. The answer is empty when the window was closed.
     */
    @PluginMethod
    fun pick(call: PluginCall) {
        val window = Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
            .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        startActivityForResult(call, window, "takePicked")
    }

    @ActivityCallback
    private fun takePicked(call: PluginCall?, result: ActivityResult) {
        if (call == null) return // the app was ended meanwhile, and the page that asked is gone
        val answer = result.data.takeIf { result.resultCode == Activity.RESULT_OK }
        val several = answer?.clipData
        val places =
            if (several == null) listOfNotNull(answer?.data) else (0 until several.itemCount).map { several.getItemAt(it).uri }
        // Not on the main thread: another app has to be asked for each name and size.
        execute {
            val files = places.map {
                val size = sizeOf(it)
                describe(it).put("size", size).put("stays", size > 0 && isOnPhone(it) && keep(it))
            }
            call.resolve(JSObject().put("files", JSArray(files)))
        }
    }

    /** Whether the file lies on the phone itself. One in a cloud would come over the network again for every page. */
    private fun isOnPhone(place: Uri): Boolean = place.authority in ON_PHONE

    /**
     * Asks the phone to let us read a file where it lies, also after the app was ended. Some apps lend a file only for the
     * moment, and the phone remembers no more than so many: of one more it would forget the oldest without a word.
     */
    private fun keep(place: Uri): Boolean {
        val resolver = context.contentResolver
        val most = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) MOST_KEPT else MOST_KEPT_BEFORE_11
        if (resolver.persistedUriPermissions.size >= most) return false
        return try {
            resolver.takePersistableUriPermission(place, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            true
        } catch (_: SecurityException) {
            false
        }
    }

    /** How many bytes the file has, or 0 when the other app does not tell. */
    private fun sizeOf(place: Uri): Long {
        val told = try {
            context.contentResolver.query(place, arrayOf(OpenableColumns.SIZE), null, null, null)?.use {
                if (it.moveToFirst() && !it.isNull(0)) it.getLong(0) else null
            }
        } catch (_: RuntimeException) {
            null // the code of the other app went wrong; its file may be good all the same
        }
        return told ?: 0L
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

    private companion object {
        /** Android remembers 512 files and folders for an app from version 11 on, and 128 before. We stay below. */
        const val MOST_KEPT = 500
        const val MOST_KEPT_BEFORE_11 = 120

        /** The parts of Android that offer what lies on the phone: its memory and its card, the downloads, and pictures and sounds. */
        val ON_PHONE = setOf(
            "com.android.externalstorage.documents",
            "com.android.providers.downloads.documents",
            "com.android.providers.media.documents",
        )
    }
}
