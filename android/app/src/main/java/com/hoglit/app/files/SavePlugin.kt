package com.hoglit.app.files

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import androidx.core.net.toUri
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.io.IOException

/**
 * The native half of `packages/platform/src/files/android-save.ts`: what the reader wants to have
 * elsewhere. For a file they choose the place in the window of the system, and that choice alone lets us write there.
 */
@CapacitorPlugin(name = "Save")
class SavePlugin : Plugin() {
    /** Asks where the file should go. The answer is its address, or nothing when the window was closed. */
    @PluginMethod
    fun create(call: PluginCall) = startActivityForResult(
        call,
        Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mediaType").orEmpty().ifEmpty { "application/octet-stream" })
            .putExtra(Intent.EXTRA_TITLE, call.getString("name")),
        "takeCreated",
    )

    @ActivityCallback
    private fun takeCreated(call: PluginCall?, result: ActivityResult) {
        val created = result.data?.data
        if (call == null) return // the app was ended meanwhile, and the page that asked is gone
        if (result.resultCode != Activity.RESULT_OK || created == null) return call.resolve()
        call.resolve(JSObject().put("address", created.toString()))
    }

    /** Writes the next piece behind those that are there. */
    @PluginMethod
    fun append(call: PluginCall) = execute {
        try {
            val out = context.contentResolver.openOutputStream(placeOf(call), "wa")
                ?: throw IOException("The place cannot be written to.")
            out.use { it.write(Base64.decode(call.getString("bytes"), Base64.DEFAULT)) }
            call.resolve()
        } catch (error: IOException) {
            call.reject("The device is full, or the place is gone.", error)
        } catch (error: RuntimeException) {
            call.reject("The place cannot be written to.", error)
        }
    }

    /** Takes away what was written only in part. */
    @PluginMethod
    fun discard(call: PluginCall) = execute {
        try {
            DocumentsContract.deleteDocument(context.contentResolver, placeOf(call))
            call.resolve()
        } catch (error: IOException) {
            call.reject("The file could not be taken away.", error)
        } catch (error: RuntimeException) {
            call.reject("The file could not be taken away.", error)
        }
    }

    /** Opens the window in which the reader chooses an app for a few words, such as a sentence of a book. */
    @PluginMethod
    fun share(call: PluginCall) {
        val words = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text"))
        activity.startActivity(Intent.createChooser(words, null))
        call.resolve()
    }

    /**
     * Opens the same window for a picture that the app has drawn. It lies in the cache, and the chosen app alone may read it.
     * Only the last one stays there: that app may still be reading it when ours is asked for the next.
     */
    @PluginMethod
    fun sharePicture(call: PluginCall) = execute {
        try {
            val folder = File(context.cacheDir, SHARED).apply { deleteRecursively(); mkdirs() }
            val picture = File(folder, File(call.getString("name").orEmpty()).name)
            picture.writeBytes(Base64.decode(call.getString("bytes"), Base64.DEFAULT))
            val place = FileProvider.getUriForFile(context, "${context.packageName}.$SHARED", picture)
            val sending = Intent(Intent.ACTION_SEND)
                .setType(call.getString("mediaType"))
                .putExtra(Intent.EXTRA_STREAM, place)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            // The window shows the picture itself, for which it needs the same right to read.
            sending.clipData = ClipData.newRawUri(null, place)
            activity.startActivity(Intent.createChooser(sending, null))
            call.resolve()
        } catch (error: IOException) {
            call.reject("The device is full.", error)
        } catch (error: RuntimeException) {
            call.reject("The picture could not be handed over.", error)
        }
    }

    /**
     * Shows a few words in Google Translate. Its app lays a small window over the book; a phone without it opens the
     * page of Google Translate instead, in whatever shows web pages there.
     */
    @PluginMethod
    fun translate(call: PluginCall) {
        val inApp = Intent(Intent.ACTION_PROCESS_TEXT)
            .setType("text/plain")
            .setPackage(TRANSLATE_APP)
            .putExtra(Intent.EXTRA_PROCESS_TEXT, call.getString("text"))
            .putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true)
        val address = call.getString("address").orEmpty()
        // Only that page: an address from the web view is never opened as it comes.
        val onPage = Intent(Intent.ACTION_VIEW, address.toUri()).takeIf { address.startsWith(TRANSLATE_PAGE) }
        if (opens(inApp) || (onPage != null && opens(onPage))) {
            call.resolve()
        } else {
            call.reject("Nothing on this phone can show a translation.")
        }
    }

    /** Starts what answers the wish, and says whether something did. */
    private fun opens(wish: Intent): Boolean = try {
        activity.startActivity(wish)
        true
    } catch (missing: ActivityNotFoundException) {
        false // the answer that was asked for: the next way is tried
    }

    private fun placeOf(call: PluginCall): Uri = Uri.parse(call.getString("address"))

    private companion object {
        /** The folder of the cache for what is shared: also in `res/xml/shared_pictures.xml` and in the manifest. */
        const val SHARED = "shared"

        /** The app of Google Translate, by the name it has in the store. */
        const val TRANSLATE_APP = "com.google.android.apps.translate"

        /** The beginning of every address that `translate-address.ts` writes. */
        const val TRANSLATE_PAGE = "https://translate.google.com/?"
    }
}
